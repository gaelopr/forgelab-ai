import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { apiUser, bad, forbidden, readJson, str } from "@/lib/api";
import { backupDatabase, backupDir, databaseIsRemote, db, runRetention } from "@/lib/db";
import { REMOTE_BACKUP_MESSAGE } from "@/lib/data/types";

function listBackups() {
  try {
    const dir = backupDir();
    return readdirSync(dir)
      .filter((name) => name.endsWith(".db"))
      .map((name) => {
        const info = statSync(path.join(dir, name));
        return { name, bytes: info.size, createdAt: info.mtimeMs };
      })
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 20);
  } catch {
    return [];
  }
}

export async function GET() {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  if (user.role !== "admin") return forbidden();
  const count = async (table: string) =>
    Number((await db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n ?? 0);
  const remote = databaseIsRemote();
  return NextResponse.json({
    ok: true,
    remote,
    tables: {
      users: await count("users"),
      progress: await count("milestone_progress"),
      sessions: await count("sessions"),
      authTokens: await count("auth_tokens"),
      syncConflicts: await count("sync_conflicts"),
      tutorMessages: await count("tutor_messages"),
    },
    backupDir: remote ? null : backupDir(),
    backups: remote ? [] : listBackups(),
  });
}

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  if (user.role !== "admin") return forbidden();
  const body = await readJson(request);
  const action = str(body.action, 30);
  if (action === "backup") {
    if (databaseIsRemote()) return bad(REMOTE_BACKUP_MESSAGE, 400);
    try {
      const backup = await backupDatabase();
      return NextResponse.json({ ok: true, backup });
    } catch (error) {
      return bad(error instanceof Error ? error.message : "Backup failed.", 500);
    }
  }
  if (action === "prune") {
    return NextResponse.json({ ok: true, removed: await runRetention() });
  }
  return bad("Unknown action.");
}
