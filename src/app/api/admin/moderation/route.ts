import { NextResponse } from "next/server";
import { apiUser, bad, forbidden, num, readJson, str } from "@/lib/api";
import { listModerationReports, moderateReport } from "@/lib/admin-store";

export async function GET() {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  if (user.role !== "admin") return forbidden();
  return NextResponse.json({ reports: await listModerationReports(100) });
}

const ACTIONS = ["remove_post", "restore_post", "resolve", "dismiss"] as const;

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  if (user.role !== "admin") return forbidden();
  const body = await readJson(request);
  const reportId = Math.trunc(num(body.reportId, 0));
  const rawAction = str(body.action, 30);
  const action = ACTIONS.includes(rawAction as (typeof ACTIONS)[number])
    ? (rawAction as (typeof ACTIONS)[number])
    : null;
  const notes = str(body.notes, 500).trim();
  if (!reportId) return bad("Choose a report.");
  if (!action) return bad("Choose a moderation action.");
  if ((action === "remove_post" || action === "dismiss") && notes.length < 3) {
    return bad("Add a short reason for the moderation decision.");
  }
  const report = await moderateReport({
    reportId,
    action,
    notes,
    moderatorId: user.id,
  });
  if (!report) return bad("Report not found.", 404);
  return NextResponse.json({ ok: true, report });
}
