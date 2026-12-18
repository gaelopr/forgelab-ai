import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { COLUMN_MIGRATIONS, SQLITE_SCHEMA } from "./schema";
import type { RunResult, SqlDriver } from "./types";

/**
 * Local SQLite driver. Used for development, tests and single-server setups
 * without DATABASE_URL. All methods are async at the interface boundary so the
 * rest of the application does not depend on the engine.
 */
export class SqliteDriver implements SqlDriver {
  readonly isRemote = false;
  private database: DatabaseSync | null = null;
  private readonly file: string;

  constructor(databasePath?: string) {
    this.file = databasePath || path.join(process.cwd(), ".data", "openlearn.db");
  }

  private open(): DatabaseSync {
    if (this.database) return this.database;
    if (this.file !== ":memory:") mkdirSync(path.dirname(this.file), { recursive: true });
    const database = new DatabaseSync(this.file);
    database.exec("PRAGMA busy_timeout = 5000;");
    if (this.file !== ":memory:") database.exec("PRAGMA journal_mode = WAL;");
    database.exec("PRAGMA foreign_keys = ON;");
    this.database = database;
    return database;
  }

  async migrate(): Promise<void> {
    const database = this.open();
    database.exec(SQLITE_SCHEMA);
    for (const [table, column, definition] of COLUMN_MIGRATIONS) {
      const columns = this.tableColumns(table);
      if (!columns.includes(column)) this.addColumn(table, column, definition);
    }
    // Index on a column added by COLUMN_MIGRATIONS, so it runs after them.
    database.exec(
      "CREATE INDEX IF NOT EXISTS idx_circle_reports_status ON circle_reports(status, created_at)",
    );
  }

  async get(sql: string, params: unknown[]): Promise<unknown> {
    return this.open().prepare(sql).get(...(params as never[]));
  }

  async all(sql: string, params: unknown[]): Promise<unknown[]> {
    return this.open().prepare(sql).all(...(params as never[])) as unknown[];
  }

  async run(sql: string, params: unknown[]): Promise<RunResult> {
    const result = this.open().prepare(sql).run(...(params as never[]));
    return { changes: Number(result.changes ?? 0) };
  }

  async insert(sql: string, params: unknown[]): Promise<number> {
    const result = this.open().prepare(sql).run(...(params as never[]));
    return Number(result.lastInsertRowid);
  }

  private tableColumns(table: string): string[] {
    const rows = this.open().prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    return rows.map((row) => row.name);
  }

  private addColumn(table: string, column: string, definition: string): void {
    this.open().exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }

  async backup(file: string): Promise<{ file: string; bytes: number }> {
    mkdirSync(path.dirname(file), { recursive: true });
    this.open().exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
    return { file, bytes: statSync(file).size };
  }

  async close(): Promise<void> {
    this.database?.close();
    this.database = null;
  }
}
