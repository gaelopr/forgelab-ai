import { NextResponse } from "next/server";
import { apiUser, bad, num, readJson, str } from "@/lib/api";
import { db, getProgress, logActivity, saveProgress } from "@/lib/db";
import { findMilestone, isUnlocked } from "@/lib/curriculum";
import {
  ensureMemoryItems,
  getMemoryItem,
  latestDiagnostic,
  recordReview,
  type ReviewGrade,
} from "@/lib/learning-store";
import { runChecks, scoreOf } from "@/lib/validation";

const GRADES: ReviewGrade[] = ["again", "hard", "good", "easy"];

async function alreadyProcessed(userId: string, eventId: string): Promise<boolean> {
  return Boolean(
    await db.prepare("SELECT 1 FROM sync_events WHERE user_id = ? AND event_id = ?").get(userId, eventId),
  );
}

async function markProcessed(userId: string, eventId: string, kind: string) {
  await db.prepare(
    "INSERT INTO sync_events (user_id, event_id, kind, applied_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING",
  ).run(userId, eventId, kind, Date.now());
}

/**
 * Accepts progress, reflections and review ratings recorded on the device
 * while offline.
 *
 * - Completion is never trusted from the device. The server runs the same
 *   checks as an online lesson and stores the computed score.
 * - Every item has a client event id. Repeating a request is safe: processed
 *   events are recorded and skipped.
 * - The newest edit wins. Older edits go to the conflict log, never silently
 *   overwrite newer work, and never downgrade a completed milestone.
 */
export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  const body = await readJson(request);
  const items = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
  if (!items.length) return NextResponse.json({ applied: 0, conflicts: 0, duplicates: 0 });

  let applied = 0;
  let conflicts = 0;
  let duplicates = 0;

  for (const raw of items) {
    const item = (raw ?? {}) as Record<string, unknown>;
    const rawKind = str(item.kind, 20);
    const kind = rawKind === "reflection" ? "reflection" : rawKind === "review" ? "review" : "progress";
    const milestoneId = str(item.milestoneId, 80);
    const found = findMilestone(milestoneId);

    if (kind === "review") {
      const grade = (GRADES.includes(str(item.grade) as ReviewGrade) ? str(item.grade) : "") as ReviewGrade;
      const reviewedAt = Math.min(Date.now(), Math.max(0, num(item.reviewedAt, Date.now())));
      const eventId =
        str(item.eventId, 100) || `legacy:review:${milestoneId}:${reviewedAt}:${grade}`;
      if (await alreadyProcessed(user.id, eventId)) {
        duplicates += 1;
        continue;
      }
      if (!found || !grade) {
        await markProcessed(user.id, eventId, "review_invalid");
        continue;
      }
      const progress = await getProgress(user.id);
      await ensureMemoryItems(user.id, progress);
      const memory = await getMemoryItem(user.id, milestoneId);
      const completed = progress.some((row) => row.milestone_id === milestoneId && row.status === "completed");
      if (!memory && !completed) {
        await markProcessed(user.id, eventId, "review_invalid");
        continue;
      }
      const correct = typeof item.correct === "boolean" ? item.correct : null;
      const updated = await recordReview({
        userId: user.id,
        itemId: milestoneId,
        grade,
        confidence: Math.min(5, Math.max(1, num(item.confidence, 3))),
        correct,
        reviewedAt,
      });
      if (updated) {
        await logActivity(
          user.id,
          "review_completed",
          JSON.stringify({ milestoneId, grade, correct, offline: true }),
          found.path.id,
        );
        await markProcessed(user.id, eventId, "review");
        applied += 1;
      }
      continue;
    }

    if (!found) continue;
    const updatedAt = Math.min(Date.now(), Math.max(0, num(item.updatedAt, Date.now())));
    const eventId =
      str(item.eventId, 100) || `legacy:${kind}:${milestoneId}:${updatedAt}:${str(item.reflection, 4000).length}`;
    if (await alreadyProcessed(user.id, eventId)) {
      duplicates += 1;
      continue;
    }

    const progress = await getProgress(user.id);
    const diagnosticStart = (await latestDiagnostic(user.id, found.path.id))?.recommended_milestone ?? null;
    const existing = progress.find((row) => row.milestone_id === milestoneId);
    if (!existing && !isUnlocked(found.path, milestoneId, progress, diagnosticStart)) {
      // Never accept offline work that bypasses the milestone order.
      await markProcessed(user.id, eventId, "progress_locked");
      continue;
    }

    // A reflection note saved offline must never downgrade completed work or
    // overwrite a newer reflection. Older notes go to the conflict log instead.
    if (kind === "reflection" && existing) {
      const result = await saveProgress({
        user_id: user.id,
        milestone_id: milestoneId,
        path_id: found.path.id,
        project_id: found.project.id,
        status: existing.status,
        score: existing.score,
        evidence: existing.evidence,
        reflection: str(item.reflection, 4000) || existing.reflection,
        updated_at: updatedAt,
      });
      if (result.applied) applied += 1;
      if (result.conflict) conflicts += 1;
      await markProcessed(user.id, eventId, "reflection");
      continue;
    }

    // Validate submitted work on the server. Client score and status are ignored.
    let code = "";
    let output = "";
    try {
      const parsed = JSON.parse(str(item.evidence, 20000) || "{}") as {
        code?: unknown;
        output?: unknown;
      };
      code = typeof parsed.code === "string" ? parsed.code.slice(0, 20000) : "";
      output = typeof parsed.output === "string" ? parsed.output.slice(0, 20000) : "";
    } catch {
      code = "";
      output = "";
    }
    const results = runChecks(found.milestone.handsOn.checks, code, output);
    const score = scoreOf(results);
    const allPassed = results.every((check) => check.passed);
    const reflection = str(item.reflection, 4000).trim();
    const wantsComplete = str(item.status) === "completed";
    const completed = wantsComplete && allPassed && reflection.length >= 10;

    const result = await saveProgress({
      user_id: user.id,
      milestone_id: milestoneId,
      path_id: found.path.id,
      project_id: found.project.id,
      status: completed ? "completed" : "in_progress",
      score,
      evidence: JSON.stringify({ code, output, results, offline: true }),
      reflection,
      updated_at: updatedAt,
    });
    if (result.applied) {
      applied += 1;
      if (completed) {
        await logActivity(user.id, "offline_session", milestoneId, found.path.id);
        await logActivity(user.id, "milestone_completed", milestoneId, found.path.id);
        await ensureMemoryItems(user.id, await getProgress(user.id));
      }
    }
    if (result.conflict) conflicts += 1;
    await markProcessed(user.id, eventId, "progress");
  }

  return NextResponse.json({ applied, conflicts, duplicates });
}
