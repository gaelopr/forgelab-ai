import { NextResponse } from "next/server";
import { apiUser, bad } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";
import { createAuthToken, getAccountSecurity, logActivity } from "@/lib/db";
import { devEmailLinksEnabled, sendEmail } from "@/lib/email";

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  if (!(await rateLimit(`verify-send:${user.id}`, 5, 15 * 60 * 1000))) {
    return bad("Too many attempts. Try again later.", 429);
  }
  if ((await getAccountSecurity(user.id)).email_verified) {
    return NextResponse.json({ ok: true, already: true });
  }
  const token = await createAuthToken(user.id, "verify_email", 24 * 60 * 60 * 1000);
  const origin = process.env.APP_URL || new URL(request.url).origin;
  const verificationUrl = `${origin}/verify-email?token=${token}`;
  const result = await sendEmail({
    to: user.email,
    subject: "Verify your Openlearn email",
    text: `Confirm your email address with this link:\n${verificationUrl}\n\nThe link works for 24 hours.`,
  });
  await logActivity(user.id, "email_verification_sent");
  return NextResponse.json({
    ok: true,
    delivered: result.delivered,
    ...(devEmailLinksEnabled() ? { verificationUrl } : {}),
  });
}
