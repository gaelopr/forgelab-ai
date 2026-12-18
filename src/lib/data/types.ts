import "server-only";

export const REMOTE_BACKUP_MESSAGE =
  "File backups are only available for the local SQLite database. Use your PostgreSQL provider's backups or pg_dump.";

export interface RunResult {
  changes: number;
}

export interface SqlDriver {
  isRemote: boolean;
  migrate(): Promise<void>;
  get(sql: string, params: unknown[]): Promise<unknown>;
  all(sql: string, params: unknown[]): Promise<unknown[]>;
  run(sql: string, params: unknown[]): Promise<RunResult>;
  /** Insert a row and return its generated numeric id. */
  insert(sql: string, params: unknown[]): Promise<number>;
  backup(file: string): Promise<{ file: string; bytes: number }>;
  close(): Promise<void>;
}
