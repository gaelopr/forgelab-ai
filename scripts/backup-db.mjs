import { DatabaseSync } from "node:sqlite";
import { mkdirSync, statSync } from "node:fs";
import path from "node:path";

// Offline backup: writes a consistent snapshot with VACUUM INTO.
// Usage: npm run backup
if (/^postgres(ql)?:\/\//i.test((process.env.DATABASE_URL || "").trim())) {
  console.error(
    "DATABASE_URL points to PostgreSQL. This script only backs up local SQLite files. Use your provider's backups or pg_dump.",
  );
  process.exit(1);
}
const source = process.env.DATABASE_PATH || path.join(process.cwd(), ".data", "openlearn.db");
const dir = process.env.BACKUP_DIR || path.join(process.cwd(), ".data", "backups");
mkdirSync(dir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const target = path.join(dir, `openlearn-${stamp}.db`);

const db = new DatabaseSync(source);
db.exec("PRAGMA busy_timeout = 5000;");
db.exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`);
db.close();
console.log(`Backup written: ${target} (${statSync(target).size} bytes)`);
