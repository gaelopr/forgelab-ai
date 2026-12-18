import { NextResponse } from "next/server";
import { apiUser, bad, bool, readJson, str } from "@/lib/api";
import { getProgress, logActivity, upsertPortfolio } from "@/lib/db";
import { findProject, projectProgress } from "@/lib/curriculum";

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  const body = await readJson(request);
  const projectId = str(body.projectId, 80);
  const found = findProject(projectId);
  if (!found) return bad("Unknown project.", 404);

  const progress = await getProgress(user.id);
  const stats = projectProgress(found.project, progress);
  if (stats.completed < stats.total) {
    return bad("Finish every milestone in this project before you publish it.", 409);
  }

  const id = `${user.id}-${projectId}`;
  await upsertPortfolio(user.id, {
    id,
    path_id: found.path.id,
    project_id: projectId,
    title: found.project.title.en,
    summary: str(body.summary, 2000) || found.project.deliverable.en,
    reflection: str(body.reflection, 4000),
    deliverable: str(body.deliverable, 500),
    skills: JSON.stringify(found.project.milestones.flatMap((m) => m.skills)),
    is_public: bool(body.isPublic) ? 1 : 0,
  });
  await logActivity(user.id, "portfolio_updated", projectId, found.path.id);
  return NextResponse.json({ ok: true, id, isPublic: bool(body.isPublic) });
}
