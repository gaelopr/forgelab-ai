import { NextResponse } from "next/server";
import { apiUser, bad, forbidden, readJson, str } from "@/lib/api";
import { REVIEW_STATUSES, saveContentReview, type ReviewStatus } from "@/lib/admin-store";

export async function GET() {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  if (user.role !== "admin" && user.role !== "educator") return forbidden();
  return NextResponse.json({ ok: true });
}

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  if (user.role !== "admin" && user.role !== "educator") return forbidden();

  const body = await readJson(request);
  const contentType = str(body.contentType, 20) === "path" ? "path" : "milestone";
  const contentId = str(body.contentId, 100);
  const status = str(body.status, 30) as ReviewStatus;
  const notes = str(body.notes, 1000).trim();

  if (!contentId) return bad("Choose a content item.");
  if (!REVIEW_STATUSES.includes(status)) return bad("Choose a valid review status.");
  if (status === "needs_revision" && notes.length < 3) {
    return bad("Add a short note that explains what needs revision.");
  }

  const row = await saveContentReview({
    contentType,
    contentId,
    status,
    notes,
    reviewerId: user.id,
  });

  if (!row) return bad("Unknown content item.", 404);
  return NextResponse.json({ ok: true, review: row });
}