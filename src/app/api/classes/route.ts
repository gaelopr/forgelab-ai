import { NextResponse } from "next/server";
import { apiUser, bad, forbidden, num, readJson, str } from "@/lib/api";
import {
  addClassAssignment,
  createClass,
  getOwnedClass,
  getStudentAssignments,
  joinClass,
  listClassesForEducator,
  listClassesForStudent,
} from "@/lib/db";
import { findMilestone, getPath } from "@/lib/curriculum";

export async function GET() {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  if (user.role === "student") {
    return NextResponse.json({
      classes: await listClassesForStudent(user.id),
      assignments: await getStudentAssignments(user.id),
    });
  }
  return NextResponse.json({ classes: await listClassesForEducator(user.id) });
}

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  const body = await readJson(request);
  const action = str(body.action, 30);

  if (action === "create") {
    if (user.role !== "educator" && user.role !== "admin") return forbidden();
    const name = str(body.name, 80).trim();
    if (name.length < 3) return bad("Give the class a name.");
    if ((await listClassesForEducator(user.id)).length >= 20) {
      return bad("You already have 20 classes.", 409);
    }
    return NextResponse.json({ ok: true, class: await createClass(user.id, name) });
  }

  if (action === "join") {
    const result = await joinClass(user.id, str(body.code, 20));
    if (!result.ok) return bad(result.error || "Class code not found.", 404);
    return NextResponse.json({ ok: true, classId: result.classId, already: Boolean(result.already) });
  }

  if (action === "assign") {
    if (user.role !== "educator" && user.role !== "admin") return forbidden();
    const classId = str(body.classId, 80);
    const pathId = str(body.pathId, 80);
    const milestoneId = str(body.milestoneId, 80) || null;
    const note = str(body.note, 500).trim() || null;
    const dueRaw = num(body.dueAt, 0);
    const dueAt = dueRaw > 0 ? dueRaw : null;

    const klass = await getOwnedClass(classId, user.id);
    if (!klass) return bad("Class not found.", 404);
    const path = getPath(pathId);
    if (!path) return bad("Unknown learning path.", 404);
    if (milestoneId) {
      const found = findMilestone(milestoneId);
      if (!found || found.path.id !== pathId) {
        return bad("That milestone is not part of this path.");
      }
    }
    const id = await addClassAssignment({ classId, pathId, milestoneId, note, dueAt });
    return NextResponse.json({ ok: true, id });
  }

  return bad("Unknown action.");
}
