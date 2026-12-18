import { NextResponse } from "next/server";
import { apiUser, bad, readJson, str } from "@/lib/api";
import { deleteUser } from "@/lib/db";
import { clearSession } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  const body = await readJson(request);
  if (str(body.confirm).trim() !== "DELETE") {
    return bad("Type DELETE to confirm.");
  }
  await deleteUser(user.id);
  await clearSession();
  return NextResponse.json({ ok: true, redirect: "/" });
}
