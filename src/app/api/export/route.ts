import { NextResponse } from "next/server";
import { apiUser, bad } from "@/lib/api";
import {
  getAccountSecurity,
  getActivity,
  getEnrollments,
  getProgress,
  getStudentAssignments,
  getProfile,
  listClassesForEducator,
  listClassesForStudent,
  listPortfolio,
} from "@/lib/db";
import {
  getMemoryItems,
  listConflicts,
  listDiagnostics,
  listSavedOpportunities,
  listTutorMessages,
  listUserCircles,
} from "@/lib/learning-store";
import { listCommunityInterests } from "@/lib/admin-store";
import { db } from "@/lib/db";

/** Data portability: the student can take everything with them. */
export async function GET() {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  const payload = {
    exportedAt: new Date().toISOString(),
    account: { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.created_at },
    security: await getAccountSecurity(user.id),
    profile: await getProfile(user.id),
    enrollments: await getEnrollments(user.id),
    progress: await getProgress(user.id),
    portfolio: await listPortfolio(user.id),
    activity: await getActivity(user.id, 200),
    diagnostics: await listDiagnostics(user.id),
    memory: await getMemoryItems(user.id),
    submissions: await db
      .prepare("SELECT * FROM project_submissions WHERE user_id = ? ORDER BY updated_at DESC")
      .all(user.id),
    drafts: await db
      .prepare("SELECT project_id, files_json, updated_at FROM project_drafts WHERE user_id = ?")
      .all(user.id),
    savedOpportunities: await listSavedOpportunities(user.id),
    companionMessages: await listTutorMessages(user.id, 100),
    reviewHistory: await db
      .prepare("SELECT item_id, grade, confidence, correct, reviewed_at FROM review_logs WHERE user_id = ? ORDER BY reviewed_at DESC LIMIT 300")
      .all(user.id),
    syncConflicts: await listConflicts(user.id, 50),
    circles: await listUserCircles(user.id),
    circlePosts: await db
      .prepare("SELECT circle_id, kind, body, created_at FROM circle_posts WHERE user_id = ? ORDER BY created_at DESC")
      .all(user.id),
    circleGoals: await db
      .prepare("SELECT id, circle_id, title, progress, updated_at FROM circle_goals WHERE user_id = ?")
      .all(user.id),
    reportsFiled: await db
      .prepare("SELECT circle_id, post_id, reason, status, created_at FROM circle_reports WHERE reporter_id = ?")
      .all(user.id),
    communityContributions: await listCommunityInterests(user.id),
    classes: await listClassesForStudent(user.id),
    classAssignments: await getStudentAssignments(user.id),
    classesTaught: user.role === "student" ? [] : await listClassesForEducator(user.id),
  };
  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="openlearn-data.json"',
    },
  });
}
