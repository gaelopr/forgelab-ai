import { DatabaseSync } from "node:sqlite";
import path from "node:path";

// Data retention cleanup. Mirrors runRetention() in src/lib/db.ts.
// Usage: npm run prune
if (/^postgres(ql)?:\/\//i.test((process.env.DATABASE_URL || "").trim())) {
  console.error(
    'DATABASE_URL points to PostgreSQL. This script only prunes local SQLite files. On PostgreSQL use POST /api/admin/maintenance with {"action":"prune"} as an admin.',
  );
  process.exit(1);
}
const file = process.env.DATABASE_PATH || path.join(process.cwd(), ".data", "openlearn.db");
const now = Date.now();
const day = 1000 * 60 * 60 * 24;
const db = new DatabaseSync(file);
db.exec("PRAGMA busy_timeout = 5000;");

const rules = [
  ["expired sessions", "DELETE FROM sessions WHERE expires_at < ?", [now]],
  [
    "expired or old auth tokens",
    "DELETE FROM auth_tokens WHERE expires_at < ? OR (used_at IS NOT NULL AND used_at < ?)",
    [now, now - 30 * day],
  ],
  ["sync conflicts older than 90 days", "DELETE FROM sync_conflicts WHERE created_at < ?", [now - 90 * day]],
  ["tutor messages older than 180 days", "DELETE FROM tutor_messages WHERE created_at < ?", [now - 180 * day]],
  [
    "practice attempts older than 180 days",
    "DELETE FROM activity WHERE kind = 'activity_attempt' AND created_at < ?",
    [now - 180 * day],
  ],
  ["expired rate-limit windows", "DELETE FROM rate_limits WHERE reset_at < ?", [now]],
];

let total = 0;
for (const [label, sql, args] of rules) {
  const result = db.prepare(sql).run(...args);
  const removed = Number(result.changes ?? 0);
  total += removed;
  console.log(`${label}: ${removed}`);
}
db.close();
console.log(`Done. Removed ${total} rows.`);
