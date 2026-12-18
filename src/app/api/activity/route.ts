import { NextResponse } from "next/server";
import { apiUser, bad, readJson, str } from "@/lib/api";
import { findMilestone, isUnlocked } from "@/lib/curriculum";
import { gradeActivity } from "@/lib/activities";
import { ACTIVITIES } from "@/content/activities";
import { getProgress, logActivity } from "@/lib/db";
import { latestDiagnostic } from "@/lib/learning-store";

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  const body = await readJson(request);
  const milestoneId = str(body.milestoneId, 80);
  const activityId = str(body.activityId, 100);
  const found = findMilestone(milestoneId);
  if (!found) return bad("Unknown milestone.", 404);

  const progress = await getProgress(user.id);
  const alreadyDone = progress.some((row) => row.milestone_id === milestoneId && row.status === "completed");
  const diagnosticStart = (await latestDiagnostic(user.id, found.path.id))?.recommended_milestone ?? null;
  if (!alreadyDone && !isUnlocked(found.path, milestoneId, progress, diagnosticStart)) {
    return bad("Finish the previous milestone first.", 409);
  }

  const activity = (ACTIVITIES[milestoneId] ?? []).find((item) => item.id === activityId);
  if (!activity) return bad("Unknown activity.", 404);
  if (activity.type === "project_submission") {
    return bad("Submit project work in the project workspace.", 400);
  }

  const result = gradeActivity(activity, body.answer);
  await logActivity(
    user.id,
    "activity_attempt",
    JSON.stringify({
      milestoneId,
      activityId,
      type: activity.type,
      correct: result.passed,
      score: result.score,
    }),
    found.path.id,
  );

  return NextResponse.json({
    ok: true,
    passed: result.passed,
    score: result.score,
    explanation: activity.explanation,
  });
}
