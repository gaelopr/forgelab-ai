import { NextResponse } from "next/server";
import {
  createAuthToken,
  createSession,
  createUser,
  findUserByEmail,
  logActivity,
  type AgeGroup,
} from "@/lib/db";
import { setSession } from "@/lib/auth";
import { bad, bool, isEmail, readJson, str } from "@/lib/api";
import { clientKey, rateLimit } from "@/lib/ratelimit";
import { devEmailLinksEnabled, sendEmail } from "@/lib/email";

export async function POST(request: Request) {
  if (!(await rateLimit(clientKey(request, "signup"), 50, 60 * 60 * 1000))) {
    return bad("Too many attempts. Try again later.", 429);
  }
  const body = await readJson(request);
  const name = str(body.name, 80).trim();
  const email = str(body.email, 160).trim().toLowerCase();
  const password = str(body.password, 200);

  if (name.length < 2) return bad("Please enter your name.");
  if (!isEmail(email)) return bad("Please enter a valid email address.");
  if (password.length < 8) return bad("Use at least 8 characters for your password.");
  if (await findUserByEmail(email)) return bad("An account with this email already exists.", 409);

  const rawAge = str(body.ageGroup, 20);
  const ageGroup: AgeGroup = rawAge === "child" || rawAge === "teen" ? rawAge : "adult";
  const guardianEmail = str(body.guardianEmail, 160).trim().toLowerCase();
  const guardianConsent = bool(body.guardianConsent);

  if (guardianEmail && !isEmail(guardianEmail)) {
    return bad("Please enter a valid parent or guardian email address.");
  }
  if (ageGroup === "child") {
    if (!guardianEmail) {
      return bad("A parent or guardian email is required for children under 13.");
    }
    if (!guardianConsent) {
      return bad("A parent or guardian must give consent for children under 13.");
    }
  }

  const user = await createUser({
    name,
    email,
    password,
    ageGroup,
    guardianEmail: guardianEmail || null,
    guardianConsentAt: guardianConsent && guardianEmail ? Date.now() : null,
  });
  const token = await createSession(user.id);
  await setSession(token);
  await logActivity(user.id, "account_created");

  const verifyToken = await createAuthToken(user.id, "verify_email", 24 * 60 * 60 * 1000);
  const origin = process.env.APP_URL || new URL(request.url).origin;
  const verificationUrl = `${origin}/verify-email?token=${verifyToken}`;
  await sendEmail({
    to: user.email,
    subject: "Verify your Openlearn email",
    text: `Welcome to Openlearn! Confirm your email address with this link:\n${verificationUrl}\n\nThe link works for 24 hours.`,
  });
  await logActivity(user.id, "email_verification_sent");

  return NextResponse.json({
    ok: true,
    redirect: "/onboarding",
    ...(devEmailLinksEnabled() ? { verificationUrl } : {}),
  });
}
