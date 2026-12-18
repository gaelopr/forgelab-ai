import { NextResponse } from "next/server";
import { apiUser, bad, forbidden, readJson, str } from "@/lib/api";
import { addFeedback, findUserById } from "@/lib/db";

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  if (user.role !== "educator" && user.role !== "admin") return forbidden();

  const body = await readJson(request);
  const studentId = str(body.studentId, 80);
  const message = str(body.message, 2000).trim();
  const milestoneId = str(body.milestoneId, 80) || undefined;
  if (message.length < 5) return bad("Write a short message first.");
  const student = await findUserById(studentId);
  if (!student || student.role !== "student") return bad("Unknown student.", 404);

  await addFeedback({ educator_id: user.id, student_id: studentId, milestone_id: milestoneId, message });
  return NextResponse.json({ ok: true });
}
