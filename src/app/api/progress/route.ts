import { NextResponse } from "next/server";
import { apiUser, bad, readJson, str } from "@/lib/api";
import { getProgress, logActivity, saveProgress, upsertPortfolio } from "@/lib/db";
import { allMilestones, findMilestone, isUnlocked, projectProgress } from "@/lib/curriculum";
import { runChecks, scoreOf } from "@/lib/validation";
import { ensureMemoryItems, latestDiagnostic } from "@/lib/learning-store";

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  const body = await readJson(request);
  const milestoneId = str(body.milestoneId, 80);
  const found = findMilestone(milestoneId);
  if (!found) return bad("Unknown milestone.", 404);

  const progress = await getProgress(user.id);
  const diagnosticStart = (await latestDiagnostic(user.id, found.path.id))?.recommended_milestone ?? null;
  if (!isUnlocked(found.path, milestoneId, progress, diagnosticStart)) {
    return bad("Finish the previous milestone first.", 409);
  }

  const code = str(body.code, 20000);
  const output = str(body.output, 20000);
  const reflection = str(body.reflection, 4000).trim();
  const wantsComplete = body.complete === true;

  const results = runChecks(found.milestone.handsOn.checks, code, output);
  const score = scoreOf(results);
  const allPassed = results.every((r) => r.passed);
  const reflectionOk = reflection.length >= 10;
  const completed = wantsComplete && allPassed && reflectionOk;

  await saveProgress({
    user_id: user.id,
    milestone_id: milestoneId,
    path_id: found.path.id,
    project_id: found.project.id,
    status: completed ? "completed" : "in_progress",
    score,
    evidence: JSON.stringify({ code, output, results }),
    reflection,
    updated_at: Date.now(),
  });

  let projectCompleted = false;
  if (completed) {
    await logActivity(user.id, "milestone_completed", milestoneId, found.path.id);
    const fresh = await getProgress(user.id);
    await ensureMemoryItems(user.id, fresh);
    const stats = projectProgress(found.project, fresh);
    projectCompleted = stats.completed === stats.total;
    if (projectCompleted) {
      await upsertPortfolio(user.id, {
        id: `${user.id}-${found.project.id}`,
        path_id: found.path.id,
        project_id: found.project.id,
        title: found.project.title.en,
        summary: found.project.deliverable.en,
        reflection: "",
        deliverable: "",
        skills: JSON.stringify(found.project.milestones.flatMap((m) => m.skills)),
        is_public: 0,
      });
      await logActivity(user.id, "project_completed", found.project.id, found.path.id);
    }
  }

  const list = allMilestones(found.path);
  const index = list.findIndex((m) => m.id === milestoneId);
  const next = index >= 0 ? list[index + 1] : undefined;

  return NextResponse.json({
    ok: true,
    results,
    score,
    allPassed,
    reflectionOk,
    status: completed ? "completed" : "in_progress",
    projectCompleted,
    nextMilestoneId: next?.id ?? null,
  });
}
