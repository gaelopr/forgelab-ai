import { NextResponse } from "next/server";
import { bad, readJson, str } from "@/lib/api";
import { clientKey, rateLimit } from "@/lib/ratelimit";
import { consumeAuthToken, logActivity, setEmailVerified } from "@/lib/db";

export async function POST(request: Request) {
  if (!(await rateLimit(clientKey(request, "verify"), 20, 15 * 60 * 1000))) {
    return bad("Too many attempts. Try again later.", 429);
  }
  const body = await readJson(request);
  const token = str(body.token, 200).trim();
  const userId = await consumeAuthToken(token, "verify_email");
  if (!userId) return bad("This verification link is invalid or has expired.", 400);
  await setEmailVerified(userId);
  await logActivity(userId, "email_verified");
  return NextResponse.json({ ok: true, redirect: "/dashboard" });
}
