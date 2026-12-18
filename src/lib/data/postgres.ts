import "server-only";
import type { Pool } from "pg";
import { POSTGRES_SCHEMA } from "./schema";
import { REMOTE_BACKUP_MESSAGE, type RunResult, type SqlDriver } from "./types";

/**
 * PostgreSQL driver for a remote PostgreSQL-compatible server (Neon, Supabase,
 * Railway, RDS, etc.). It uses the `pg` package and converts the SQLite-style
 * `?` placeholders used by the stores to PostgreSQL `$1, $2, ...`.
 */
export function toPostgresSql(sql: string): string {
  let output = "";
  let index = 0;
  let quoted = false;
  for (let i = 0; i < sql.length; i += 1) {
    const char = sql[i];
    if (char === "'") {
      output += char;
      if (quoted && sql[i + 1] === "'") {
        output += "'";
        i += 1;
      } else {
        quoted = !quoted;
      }
      continue;
    }
    if (char === "?" && !quoted) {
      index += 1;
      output += `$${index}`;
      continue;
    }
    output += char;
  }
  return output;
}

export class PostgresDriver implements SqlDriver {
  readonly isRemote = true;
  private pool: Pool | null = null;
  private readonly url: string;
  private readonly sslMode?: string;

  constructor(url: string, sslMode?: string) {
    this.url = url;
    this.sslMode = sslMode;
  }

  private async connection(): Promise<Pool> {
    if (this.pool) return this.pool;
    const pg = await import("pg");
    const mod = (pg.default ?? pg) as typeof import("pg");
    // PostgreSQL returns BIGINT and NUMERIC as strings by default. The schema
    // stores millisecond timestamps in BIGINT; convert them to numbers.
    mod.types.setTypeParser(20, (value) => Number(value));
    mod.types.setTypeParser(1700, (value) => Number(value));
    let ssl: boolean | { rejectUnauthorized: boolean } | undefined;
    if (this.sslMode === "disable" || this.sslMode === "false") ssl = false;
    else if (this.sslMode === "no-verify") ssl = { rejectUnauthorized: false };
    else if (this.sslMode === "require" || this.sslMode === "true") ssl = true;
    const poolMax = Number(process.env.DATABASE_POOL_MAX || 10);
    this.pool = new mod.Pool({
      connectionString: this.url,
      ssl,
      max: Number.isFinite(poolMax) && poolMax >= 1 ? Math.floor(poolMax) : 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
    this.pool.on("error", (error) => {
      console.error("[db:postgres] idle client error", error.message);
    });
    return this.pool;
  }

  async migrate(): Promise<void> {
    const pool = await this.connection();
    await pool.query(POSTGRES_SCHEMA);
  }

  async get(sql: string, params: unknown[]): Promise<unknown> {
    const pool = await this.connection();
    const result = await pool.query(toPostgresSql(sql), params);
    return result.rows[0];
  }

  async all(sql: string, params: unknown[]): Promise<unknown[]> {
    const pool = await this.connection();
    const result = await pool.query(toPostgresSql(sql), params);
    return result.rows;
  }

  async run(sql: string, params: unknown[]): Promise<RunResult> {
    const pool = await this.connection();
    const result = await pool.query(toPostgresSql(sql), params);
    return { changes: result.rowCount ?? 0 };
  }

  async insert(sql: string, params: unknown[]): Promise<number> {
    const pool = await this.connection();
    const text = toPostgresSql(sql);
    const statement = /\breturning\b/i.test(text) ? text : `${text} RETURNING id`;
    const result = await pool.query(statement, params);
    return Number(result.rows[0]?.id ?? 0);
  }

  async backup(file: string): Promise<{ file: string; bytes: number }> {
    void file;
    throw new Error(REMOTE_BACKUP_MESSAGE);
  }

  async close(): Promise<void> {
    if (this.pool) await this.pool.end();
    this.pool = null;
  }
}
