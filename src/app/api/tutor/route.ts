import { NextResponse } from "next/server";
import { apiUser, bad, num, readJson, str } from "@/lib/api";
import { db, getProfile } from "@/lib/db";
import { findMilestone } from "@/lib/curriculum";
import { clientKey, rateLimit } from "@/lib/ratelimit";
import {
  EXPLAIN_STYLES,
  EXPLAIN_VARIANTS,
  TEACHING_MODES,
  buildLearnerContext,
  detectSituation,
  preparedReply,
  situationAddon,
  systemInstruction,
  type ExplainStyle,
  type ExplainVariant,
  type TeachingMode,
} from "@/lib/companion";
import {
  addTutorMessage,
  clearTutorMessages,
  listTutorMessages,
} from "@/lib/learning-store";

function parseMode(value: string): TeachingMode {
  if (TEACHING_MODES.includes(value as TeachingMode)) return value as TeachingMode;
  // Older clients used "simple". Keep the request valid without changing meaning.
  if (value === "simple") return "explain";
  return "explain";
}

function dailyAiLimit(): number {
  const raw = Number(process.env.TUTOR_DAILY_LIMIT);
  if (!Number.isFinite(raw) || raw < 1) return 40;
  return Math.min(200, Math.floor(raw));
}

async function aiCallsToday(userId: string): Promise<number> {
  const row = await db
    .prepare(
      "SELECT COUNT(*) AS n FROM tutor_messages WHERE user_id = ? AND mode = 'ai' AND created_at > ?",
    )
    .get(userId, Date.now() - 24 * 60 * 60 * 1000) as { n: number } | undefined;
  return Number(row?.n ?? 0);
}

export async function GET() {
  const user = await apiUser();
  if (!user) return bad("Sign in to use the companion.", 401);
  return NextResponse.json({ messages: await listTutorMessages(user.id, 30) });
}

export async function DELETE() {
  const user = await apiUser();
  if (!user) return bad("Sign in to use the companion.", 401);
  await clearTutorMessages(user.id);
  return NextResponse.json({ ok: true });
}

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to use the companion.", 401);
  if (!(await rateLimit(clientKey(request, `tutor:${user.id}`), 30, 60 * 60 * 1000))) {
    return bad(
      "You reached the companion limit for this hour. Your prepared lesson hints still work.",
      429,
    );
  }

  const body = await readJson(request);
  const message = str(body.message, 2000).trim();
  const milestoneId = str(body.milestoneId, 80);
  const style = (
    EXPLAIN_STYLES.includes(str(body.style) as ExplainStyle) ? str(body.style) : "simple"
  ) as ExplainStyle;
  const teachingMode = parseMode(str(body.teachingMode) || str(body.mode) || "explain");
  const rawVariant = str(body.explainDifferently, 40);
  const variant = EXPLAIN_VARIANTS.includes(rawVariant as ExplainVariant)
    ? (rawVariant as ExplainVariant)
    : undefined;
  const hintLevel = Math.min(4, Math.max(1, num(body.hintLevel, 1)));
  if (message.length < 2) return bad("Write a question first.");

  const profile = await getProfile(user.id);
  const lang = profile.ai_lang;
  const milestone = milestoneId ? findMilestone(milestoneId) : undefined;

  // Keep a short transcript for continuity before saving this user message.
  const previous = await listTutorMessages(user.id, 8);
  await addTutorMessage({ userId: user.id, role: "user", text: message, milestoneId: milestoneId || null });

  const context = await buildLearnerContext(user.id, milestoneId || undefined, lang);
  const situation = detectSituation(message);
  const fallback = (extraNote?: string) =>
    `${preparedReply({ lang, milestone, mode: teachingMode, hintLevel, variant, message })}${situationAddon(situation, lang)}${extraNote ? `\n\n${extraNote}` : ""}`;

  const preparedResponse = async (note?: string) => {
    const reply = fallback(note);
    await addTutorMessage({
      userId: user.id,
      role: "tutor",
      text: reply,
      mode: "prepared",
      milestoneId: milestoneId || null,
    });
    return NextResponse.json({
      reply,
      mode: "prepared",
      teachingMode,
      explainDifferently: variant ?? null,
      ...(note ? { note } : {}),
    });
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return preparedResponse();
  if (await aiCallsToday(user.id) >= dailyAiLimit()) {
    return preparedResponse(
      lang === "es"
        ? "Se alcanzó el límite diario del tutor con IA. Esta respuesta usa contenido preparado de la lección; puedes seguir estudiando y repasar sin límite."
        : "The daily live AI limit was reached. This reply uses prepared lesson content; lessons and reviews still work without a limit.",
    );
  }

  const transcript = previous
    .slice(-6)
    .map((item) => `${item.role === "user" ? "Learner" : "Companion"}: ${item.text}`)
    .join("\n");
  const contents = transcript
    ? `Conversation so far:\n${transcript}\n\nLearner: ${message}`
    : message;

  try {
    const { GoogleGenAI } = await import("@google/genai");
    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    let text = "";
    let lastError: unknown = null;
    // One retry for a temporary service failure. Timeouts stay short for
    // learners on slow or limited connections.
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction: systemInstruction({
              ctx: context,
              mode: teachingMode,
              style,
              hintLevel,
              variant,
              milestone,
            }),
            temperature: 0.4,
            maxOutputTokens: 700,
            httpOptions: { timeout: 20000 },
          },
        });
        text = response.text?.trim().slice(0, 6000) ?? "";
        if (text) break;
        lastError = new Error("empty_response");
      } catch (error) {
        lastError = error;
        if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
    if (!text) {
      // Log only metadata. Never log learner questions or tutor replies.
      const code =
        lastError && typeof lastError === "object" && "status" in lastError
          ? String((lastError as { status?: unknown }).status ?? "unknown")
          : "service_error";
      console.warn(`[tutor] live call failed (${code}); using prepared reply`);
      return preparedResponse(
        lang === "es"
          ? "El servicio de IA no respondió a tiempo. Esta respuesta usa contenido preparado de la lección."
          : "The AI service did not answer in time. This reply uses prepared lesson content.",
      );
    }
    await addTutorMessage({
      userId: user.id,
      role: "tutor",
      text,
      mode: "ai",
      milestoneId: milestoneId || null,
    });
    return NextResponse.json({
      reply: text,
      mode: "ai",
      teachingMode,
      explainDifferently: variant ?? null,
    });
  } catch (error) {
    const code =
      error && typeof error === "object" && "status" in error
        ? String((error as { status?: unknown }).status ?? "unknown")
        : "setup_error";
    console.warn(`[tutor] live call could not start (${code}); using prepared reply`);
    return preparedResponse(
      lang === "es"
        ? "El servicio de IA no está disponible ahora. Esta respuesta usa contenido preparado de la lección."
        : "The AI service is not available now. This reply uses prepared lesson content.",
    );
  }
}
