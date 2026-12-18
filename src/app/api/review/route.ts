import { NextResponse } from "next/server";
import { apiUser, bad, num, readJson, str } from "@/lib/api";
import { getProgress, logActivity } from "@/lib/db";
import { findMilestone } from "@/lib/curriculum";
import {
  ensureMemoryItems,
  getMemoryItem,
  postponeDueReviews,
  recordReview,
  type ReviewGrade,
} from "@/lib/learning-store";
import { clientKey, rateLimit } from "@/lib/ratelimit";

const GRADES: ReviewGrade[] = ["again", "hard", "good", "easy"];

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  if (!(await rateLimit(clientKey(request, `review:${user.id}`), 180, 60 * 60 * 1000))) {
    return bad("Too many review ratings in one hour. Your queue is saved; try again later.", 429);
  }
  const body = await readJson(request);
  const action = str(body.action, 40) || "rate";

  if (action === "postpone") {
    const count = await postponeDueReviews(user.id);
    return NextResponse.json({ ok: true, postponed: count });
  }

  const itemId = str(body.itemId, 80);
  const grade = (GRADES.includes(str(body.grade) as ReviewGrade) ? str(body.grade) : "") as ReviewGrade;
  if (!grade) return bad("Choose a valid review rating.");
  const found = findMilestone(itemId);
  if (!found) return bad("Unknown review item.", 404);

  // Create the item if a milestone was completed before memory items existed.
  await ensureMemoryItems(user.id, await getProgress(user.id));
  if (!await getMemoryItem(user.id, itemId)) {
    const completed = (await getProgress(user.id)).some((row) => row.milestone_id === itemId && row.status === "completed");
    if (!completed) return bad("Complete the milestone before reviewing it.", 409);
  }

  const confidence = Math.min(5, Math.max(1, num(body.confidence, 3)));
  const correct = typeof body.correct === "boolean" ? body.correct : null;
  const updated = await recordReview({ userId: user.id, itemId, grade, confidence, correct });
  if (!updated) return bad("Could not update this review item.", 400);

  await logActivity(
    user.id,
    "review_completed",
    JSON.stringify({ milestoneId: itemId, grade, correct }),
    found.path.id,
  );

  return NextResponse.json({
    ok: true,
    dueAt: updated.due_at,
    intervalDays: updated.interval_days,
    ease: updated.ease,
    repetitions: updated.repetitions,
  });
}
