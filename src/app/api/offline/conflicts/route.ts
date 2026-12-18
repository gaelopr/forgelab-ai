import { NextResponse } from "next/server";
import { apiUser, bad } from "@/lib/api";
import { listConflicts } from "@/lib/learning-store";

export async function GET() {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  return NextResponse.json({ conflicts: await listConflicts(user.id, 20) });
}
