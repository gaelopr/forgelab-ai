import { NextResponse } from "next/server";
import { apiUser, bad, readJson, str } from "@/lib/api";
import { enroll, getEnrollments, logActivity, unenroll } from "@/lib/db";
import { getPath } from "@/lib/curriculum";

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  const body = await readJson(request);
  const pathId = str(body.pathId, 80);
  const action = str(body.action) || "enroll";
  if (!getPath(pathId)) return bad("Unknown path.", 404);

  if (action === "leave") {
    await unenroll(user.id, pathId);
    return NextResponse.json({ ok: true, enrolled: false });
  }
  await enroll(user.id, pathId);
  await logActivity(user.id, "path_enrolled", pathId, pathId);
  return NextResponse.json({ ok: true, enrolled: true, enrolledPaths: await getEnrollments(user.id) });
}
