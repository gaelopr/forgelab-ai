import { NextResponse } from "next/server";
import { bad, readJson, str } from "@/lib/api";
import { clientKey, rateLimit } from "@/lib/ratelimit";
import { consumeAuthToken, deleteSessionsForUser, logActivity, updatePassword } from "@/lib/db";

export async function POST(request: Request) {
  if (!(await rateLimit(clientKey(request, "reset"), 10, 15 * 60 * 1000))) {
    return bad("Too many attempts. Try again later.", 429);
  }
  const body = await readJson(request);
  const token = str(body.token, 200).trim();
  const password = str(body.password, 200);
  if (!token) return bad("This reset link is not valid.");
  if (password.length < 8) return bad("Use at least 8 characters for your password.");

  const userId = await consumeAuthToken(token, "reset_password");
  if (!userId) return bad("This reset link is invalid or has expired.", 400);
  await updatePassword(userId, password);
  await deleteSessionsForUser(userId);
  await logActivity(userId, "password_reset");
  return NextResponse.json({ ok: true, redirect: "/login" });
}
