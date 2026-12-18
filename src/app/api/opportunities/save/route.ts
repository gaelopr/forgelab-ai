import { NextResponse } from "next/server";
import { apiUser, bad, bool, readJson, str } from "@/lib/api";
import { opportunityById } from "@/lib/opportunities";
import { logActivity } from "@/lib/db";
import { listSavedOpportunities, toggleSavedOpportunity } from "@/lib/learning-store";

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  const body = await readJson(request);
  const opportunityId = str(body.opportunityId, 80);
  if (!await opportunityById(opportunityId)) return bad("Unknown opportunity.", 404);
  const saved = await toggleSavedOpportunity(user.id, opportunityId, bool(body.save));
  if (saved) await logActivity(user.id, "opportunity_saved", opportunityId);
  return NextResponse.json({ ok: true, saved, savedIds: await listSavedOpportunities(user.id) });
}
