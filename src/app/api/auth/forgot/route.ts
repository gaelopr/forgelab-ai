import { NextResponse } from "next/server";
import { bad, isEmail, readJson, str } from "@/lib/api";
import { clientKey, rateLimit } from "@/lib/ratelimit";
import { createAuthToken, findUserByEmail, logActivity } from "@/lib/db";
import { devEmailLinksEnabled, sendEmail } from "@/lib/email";

export async function POST(request: Request) {
  if (!(await rateLimit(clientKey(request, "forgot"), 6, 15 * 60 * 1000))) {
    return bad("Too many attempts. Try again later.", 429);
  }
  const body = await readJson(request);
  const email = str(body.email, 160).trim().toLowerCase();
  if (!isEmail(email)) return bad("Please enter a valid email address.");

  const user = await findUserByEmail(email);
  let resetUrl: string | undefined;
  let delivered = false;
  if (user) {
    const token = await createAuthToken(user.id, "reset_password", 60 * 60 * 1000);
    const origin = process.env.APP_URL || new URL(request.url).origin;
    resetUrl = `${origin}/reset-password?token=${token}`;
    const result = await sendEmail({
      to: user.email,
      subject: "Reset your Openlearn password",
      text: `Use this link within 1 hour to choose a new password:\n${resetUrl}\n\nIf you did not ask for this, ignore this email.`,
    });
    delivered = result.delivered;
    await logActivity(user.id, "password_reset_requested");
  }
  // Always the same answer so the form does not reveal which emails exist.
  return NextResponse.json({
    ok: true,
    delivered,
    ...(devEmailLinksEnabled() && resetUrl ? { resetUrl } : {}),
  });
}
