import "server-only";

/**
 * Email delivery for verification and password reset links.
 *
 * If RESEND_API_KEY is set, mail goes through Resend's HTTP API. Without a
 * key the message is written to the server log and the caller marks the
 * delivery as not sent, so the interface can stay honest about it.
 */
export async function sendEmail(input: {
  to: string;
  subject: string;
  text: string;
}): Promise<{ delivered: boolean }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "Openlearn <onboarding@resend.dev>";
  if (!key) {
    if (process.env.NODE_ENV === "production") {
      console.warn("[email:not-configured] RESEND_API_KEY is not set. The message was not delivered.");
    }
    console.info(`[email:not-sent] To: ${input.to}\nSubject: ${input.subject}\n${input.text}`);
    return { delivered: false };
  }
  const endpoint = (process.env.RESEND_API_URL || "https://api.resend.com/emails").trim();
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [input.to], subject: input.subject, text: input.text }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error(`[email:failed] Resend responded ${response.status}: ${detail.slice(0, 300)}`);
    }
    return { delivered: response.ok };
  } catch (error) {
    console.error(
      `[email:failed] ${error instanceof Error ? error.message : String(error)}`,
    );
    return { delivered: false };
  }
}

/** Links are returned to the browser only when EMAIL_DEV_MODE is explicitly on. */
export function devEmailLinksEnabled(): boolean {
  return process.env.EMAIL_DEV_MODE === "true";
}
