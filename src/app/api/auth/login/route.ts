import { NextResponse } from "next/server";
import { createSession, findUserByEmail, verifyPassword } from "@/lib/db";
import { setSession } from "@/lib/auth";
import { bad, isEmail, readJson, str } from "@/lib/api";
import { clientKey, rateLimit } from "@/lib/ratelimit";

export async function POST(request: Request) {
  if (!(await rateLimit(clientKey(request, "login"), 20, 15 * 60 * 1000))) {
    return bad("Too many attempts. Wait a few minutes and try again.", 429);
  }
  const body = await readJson(request);
  const email = str(body.email, 160).trim().toLowerCase();
  const password = str(body.password, 200);
  if (!isEmail(email) || !password) return bad("Enter your email and password.");

  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return bad("Email or password is not correct.", 401);
  }
  const token = await createSession(user.id);
  await setSession(token);
  return NextResponse.json({ ok: true, redirect: "/dashboard" });
}
