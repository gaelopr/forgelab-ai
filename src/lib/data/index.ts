import "server-only";
import { PostgresDriver } from "./postgres";
import { SqliteDriver } from "./sqlite";
import type { SqlDriver } from "./types";

/**
 * Store selection.
 *
 * - DATABASE_URL=postgres://... or postgresql://...  -> PostgreSQL remote
 * - otherwise DATABASE_PATH (or .data/openlearn.db) -> local SQLite
 *
 * The driver is created lazily and reused through dev hot reload.
 */
const globalForDriver = globalThis as unknown as { __openlearnDriver?: SqlDriver };

export function getDriver(): SqlDriver {
  if (globalForDriver.__openlearnDriver) return globalForDriver.__openlearnDriver;
  const url = (process.env.DATABASE_URL || "").trim();
  const driver: SqlDriver = /^postgres(ql)?:\/\//i.test(url)
    ? new PostgresDriver(url, process.env.DATABASE_SSL)
    : new SqliteDriver(process.env.DATABASE_PATH);
  globalForDriver.__openlearnDriver = driver;
  return driver;
}

export type { RunResult, SqlDriver } from "./types";
