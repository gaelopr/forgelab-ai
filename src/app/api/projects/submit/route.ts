import { NextResponse } from "next/server";
import { apiUser, bad, readJson, str } from "@/lib/api";
import { findProject, projectProgress } from "@/lib/curriculum";
import { getProfile, getProgress, listPortfolio, logActivity, upsertPortfolio } from "@/lib/db";
import { briefForProject, type RubricCriterion } from "@/content/projects";
import { saveProjectSubmission } from "@/lib/learning-store";
import { clientKey, rateLimit } from "@/lib/ratelimit";

function wordCount(value: string): number {
  return value.trim().split(/\s+/).filter(Boolean).length;
}

function autoLevel(criterion: RubricCriterion, input: { complete: boolean; deliverable: string; reflection: string }): number {
  if (criterion.auto === "milestones") return input.complete ? 4 : 1;
  if (criterion.auto === "deliverable") {
    const hasLink = /^https?:\/\/\S+$/i.test(input.deliverable.trim()) || input.deliverable.trim().length >= 8;
    return input.complete && hasLink ? 4 : hasLink ? 3 : 1;
  }
  if (criterion.auto === "reflection") {
    const words = wordCount(input.reflection);
    return words >= 40 ? 4 : words >= 20 ? 3 : words >= 10 ? 2 : 1;
  }
  return 0;
}

function feedbackFor(
  criterion: RubricCriterion,
  level: number,
  auto: boolean,
  lang: "en" | "es",
): string {
  const label = lang === "es" ? criterion.label.es ?? criterion.label.en : criterion.label.en;
  const description = lang === "es" ? criterion.description.es ?? criterion.description.en : criterion.description.en;
  if (auto) {
    if (level >= 4) {
      return lang === "es"
        ? `${label}: se cumplió el criterio comprobable. ${description}`
        : `${label}: the checkable part of this criterion is met. ${description}`;
    }
    if (level >= 3) {
      return lang === "es"
        ? `${label}: casi completo. Añade un poco más de detalle para cumplirlo del todo.`
        : `${label}: almost complete. Add a little more detail to meet it fully.`;
    }
    return lang === "es"
      ? `${label}: falta evidencia. Revisa este punto antes de compartir el proyecto.`
      : `${label}: evidence is missing. Fix this point before you share the project.`;
  }
  if (level >= 4) {
    return lang === "es"
      ? `${label}: tu autoevaluación es sólida. Explica un ejemplo concreto en tu reflexión.`
      : `${label}: your self-assessment is strong. Name one concrete example in your reflection.`;
  }
  if (level === 3) {
    return lang === "es"
      ? `${label}: buen avance. Revisa un detalle que aún puedes mejorar.`
      : `${label}: good progress. Check one detail you can still improve.`;
  }
  if (level === 2) {
    return lang === "es"
      ? `${label}: en desarrollo. Escribe qué cambiarías y vuelve a intentarlo.`
      : `${label}: developing. Write what you would change and try that part again.`;
  }
  return lang === "es"
    ? `${label}: punto de partida. Revisa la lección relacionada antes de mejorar esta parte.`
    : `${label}: starting point. Review the related lesson before improving this part.`;
}

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  if (!(await rateLimit(clientKey(request, `submit:${user.id}`), 30, 60 * 60 * 1000))) {
    return bad("You reached the submission limit for this hour. Your draft is safe.", 429);
  }
  const profile = await getProfile(user.id);
  const lang = profile.ui_lang;
  const body = await readJson(request);
  const projectId = str(body.projectId, 80);
  const found = findProject(projectId);
  if (!found) return bad("Unknown project.", 404);

  const progress = await getProgress(user.id);
  const stats = projectProgress(found.project, progress);
  if (stats.completed < stats.total) {
    return bad(
      lang === "es"
        ? "Completa todos los hitos del proyecto antes de entregarlo."
        : "Finish every milestone in the project before you submit it.",
      409,
    );
  }

  const brief = briefForProject(projectId);
  if (!brief) return bad("This project has no rubric yet.", 404);
  const deliverable = str(body.deliverable, 500).trim();
  const reflection = str(body.reflection, 4000).trim();
  if (!deliverable) {
    return bad(lang === "es" ? "Añade un enlace o una nota sobre tu entregable." : "Add a link or a short note about your deliverable.");
  }
  if (wordCount(reflection) < 12) {
    return bad(
      lang === "es"
        ? "Escribe al menos una frase completa sobre lo que aprendiste."
        : "Write at least one full sentence about what you learned.",
    );
  }

  const supplied = (body.rubric ?? {}) as Record<string, unknown>;
  const complete = stats.completed === stats.total;
  const levels: { criterion: RubricCriterion; level: number; auto: boolean }[] = [];
  for (const criterion of brief.rubric) {
    const computed = autoLevel(criterion, { complete, deliverable, reflection });
    const isAuto = computed > 0;
    const self = Number(supplied[criterion.id]);
    if (!isAuto && !(Number.isInteger(self) && self >= 1 && self <= 4)) {
      return bad(
        lang === "es"
          ? "Evalúa cada criterio con la rúbrica antes de entregar."
          : "Rate every rubric criterion before you submit.",
      );
    }
    levels.push({ criterion, level: isAuto ? computed : self, auto: isAuto });
  }

  const totalWeight = levels.reduce((sum, item) => sum + item.criterion.weight, 0);
  const totalScore = Math.round(
    (levels.reduce((sum, item) => sum + (item.level / 4) * 100 * item.criterion.weight, 0) /
      Math.max(1, totalWeight)),
  );
  const feedback = levels.map((item) => ({
    criterionId: item.criterion.id,
    label: item.criterion.label[lang] ?? item.criterion.label.en,
    level: item.level,
    auto: item.auto,
    weight: item.criterion.weight,
    feedback: feedbackFor(item.criterion, item.level, item.auto, lang),
  }));

  const submission = await saveProjectSubmission({
    userId: user.id,
    projectId,
    deliverable,
    reflection,
    rubric: levels.map((item) => ({ id: item.criterion.id, level: item.level, auto: item.auto })),
    totalScore,
    feedback,
  });

  const existingPortfolio = (await listPortfolio(user.id)).find((entry) => entry.project_id === projectId);
  await upsertPortfolio(user.id, {
    id: existingPortfolio?.id ?? `${user.id}-${projectId}`,
    path_id: found.path.id,
    project_id: projectId,
    title: found.project.title.en,
    summary: found.project.deliverable.en,
    reflection,
    deliverable,
    skills: JSON.stringify(found.project.milestones.flatMap((m) => m.skills)),
    is_public: existingPortfolio?.is_public ?? 0,
  });
  await logActivity(user.id, "project_submitted", JSON.stringify({ projectId, score: totalScore }), found.path.id);

  return NextResponse.json({
    ok: true,
    submissionId: submission.id,
    totalScore,
    feedback,
    autoLevels: levels.filter((item) => item.auto).map((item) => ({ id: item.criterion.id, level: item.level })),
    portfolioReady: true,
    note:
      lang === "es"
        ? "Esta evaluación combina comprobaciones automáticas con tu autoevaluación. No fue revisada por un docente."
        : "This evaluation combines automatic checks with your self-assessment. It was not reviewed by an educator.",
  });
}
