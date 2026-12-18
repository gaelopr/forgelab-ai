import { NextResponse } from "next/server";
import { apiUser, bad, num, readJson, str } from "@/lib/api";
import { findProject } from "@/lib/curriculum";
import { getProgress, logActivity } from "@/lib/db";
import { saveProjectDraft } from "@/lib/learning-store";
import { clientKey, rateLimit } from "@/lib/ratelimit";

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  if (!(await rateLimit(clientKey(request, `draft:${user.id}`), 240, 60 * 60 * 1000))) {
    return bad("Autosave paused for this hour. Your files remain on this device.", 429);
  }
  const body = await readJson(request);
  const projectId = str(body.projectId, 80);
  const found = findProject(projectId);
  if (!found) return bad("Unknown project.", 404);

  const rawFiles = Array.isArray(body.files) ? body.files.slice(0, 12) : [];
  const files = rawFiles
    .map((raw) => {
      const item = (raw ?? {}) as Record<string, unknown>;
      return { name: str(item.name, 120), content: str(item.content, 40000) };
    })
    .filter((file) => file.name.trim().length > 0);
  if (!files.length) return bad("Add at least one file before saving.");
  if (files.reduce((n, file) => n + file.content.length, 0) > 120000) {
    return bad("This draft is too large to sync. Keep it under 120,000 characters.", 413);
  }

  const updatedAt = Math.min(Date.now(), Math.max(0, num(body.updatedAt, Date.now())));
  const result = await saveProjectDraft({ userId: user.id, projectId, files, updatedAt });
  if (result.applied) {
    await logActivity(user.id, "project_draft", JSON.stringify({ projectId, files: files.length }), found.path.id);
  }
  return NextResponse.json({
    ok: true,
    applied: result.applied,
    conflict: result.conflict,
    updatedAt: result.updatedAt,
    completedMilestones: (await getProgress(user.id)).filter((row) =>
      found.project.milestones.some((m) => m.id === row.milestone_id && row.status === "completed"),
    ).length,
  });
}
