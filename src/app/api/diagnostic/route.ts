import { NextResponse } from "next/server";
import { apiUser, bad, readJson, str } from "@/lib/api";
import { allMilestones, getPath } from "@/lib/curriculum";
import { DIAGNOSTIC_QUESTIONS, diagnosticForPath } from "@/content/diagnostics";
import { logActivity } from "@/lib/db";
import { saveDiagnostic } from "@/lib/learning-store";

type Level = "foundation" | "building" | "confident";

/**
 * Grade an optional diagnostic attempt on the server. Adaptive question choice
 * happens in the browser, but the server checks that every submitted question
 * belongs to the path and calculates the level itself.
 */
export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  const body = await readJson(request);
  const pathId = str(body.pathId, 80);
  const path = getPath(pathId);
  if (!path) return bad("Unknown path.", 404);

  const rawAnswers = Array.isArray(body.answers) ? body.answers.slice(0, 12) : [];
  if (rawAnswers.length < 3) return bad("Answer at least three questions first.");

  const pool = diagnosticForPath(pathId);
  const seen = new Set<string>();
  let correct = 0;
  let answered = 0;
  const misconceptions: string[] = [];
  const graded: { questionId: string; correct: boolean; conceptId?: string }[] = [];

  for (const raw of rawAnswers) {
    const item = (raw ?? {}) as Record<string, unknown>;
    const questionId = str(item.questionId, 80);
    const question = pool.find((entry) => entry.id === questionId);
    if (!question || seen.has(questionId)) continue;
    seen.add(questionId);
    answered += 1;
    const selected = Number(item.answer);
    const isCorrect = Number.isInteger(selected) && selected === question.answer;
    if (isCorrect) correct += 1;
    else if (Number.isInteger(selected) && question.options[selected]?.misconception) {
      misconceptions.push(question.options[selected].misconception!.en);
    }
    graded.push({ questionId, correct: isCorrect, conceptId: question.conceptId });
  }

  if (!answered) return bad("No valid answers were found.");

  const score = Math.round((correct / answered) * 100);
  const level: Level = score >= 80 ? "confident" : score >= 45 ? "building" : "foundation";
  const milestones = allMilestones(path);
  const index = level === "confident" ? Math.min(2, milestones.length - 1) : level === "building" ? Math.min(1, milestones.length - 1) : 0;
  const recommended = milestones[Math.max(0, index)] ?? null;

  await saveDiagnostic({
    userId: user.id,
    pathId,
    level,
    score,
    answers: graded,
    misconceptions,
    recommendedMilestone: recommended?.id ?? null,
  });
  await logActivity(user.id, "diagnostic_completed", `${pathId}:${level}:${score}`, pathId);

  return NextResponse.json({
    ok: true,
    score,
    answered,
    correct,
    level,
    misconceptions: [...new Set(misconceptions)].slice(0, 4),
    recommendedMilestoneId: recommended?.id ?? null,
    recommendedMilestoneTitle: recommended?.title ?? null,
    // The diagnostic never unlocks or skips lessons. It only suggests a start.
    nextHref: recommended ? `/paths/${pathId}?diagnostic=1` : `/paths/${pathId}`,
    questionsInPool: DIAGNOSTIC_QUESTIONS.filter((q) => q.pathId === pathId).length,
  });
}

