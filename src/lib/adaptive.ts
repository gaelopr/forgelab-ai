import "server-only";
import { db } from "./db";
import type { ProgressRow } from "./db";
import {
  getEnrollments,
  getProfile,
  getProgress,
  listPortfolio,
  type Profile,
} from "./db";
import {
  allMilestones,
  findMilestone,
  getPath,
  pathProgress,
  projectProgress,
  skillLabel,
} from "./curriculum";
import { KNOWLEDGE_CONCEPTS, KNOWLEDGE_SUBJECTS, type KnowledgeConcept } from "@/content/knowledge";
import { paths } from "@/content";
import {
  ensureMemoryItems,
  getMemoryItems,
  listDiagnostics,
  getLatestSubmission,
  getProjectDraft,
  listSavedOpportunities,
  type MemoryItem,
} from "./learning-store";
import { PROJECT_BRIEFS, briefForProject } from "@/content/projects";
import type { Lang, Localized } from "./i18n";

export type MasteryState = "not_started" | "learning" | "practiced" | "demonstrated" | "needs_review";

export interface ConceptMastery {
  concept: KnowledgeConcept;
  state: MasteryState;
  score: number;
  evidence: {
    lesson: number;
    practice: number;
    explanation: number;
    application: number;
    review: number;
  };
  evidenceLabels: { en: string; es: string }[];
  nextReviewAt: number | null;
  overdue: boolean;
  completedLesson: boolean;
  attempted: boolean;
}

interface ActivityEvidenceRow {
  kind: string;
  path_id: string | null;
  detail: string | null;
  created_at: number;
}

const MASTERY_LABELS: Record<MasteryState, Localized> = {
  not_started: { en: "Not started", es: "Sin empezar" },
  learning: { en: "Learning", es: "Aprendiendo" },
  practiced: { en: "Practiced", es: "Practicado" },
  demonstrated: { en: "Demonstrated", es: "Demostrado" },
  needs_review: { en: "Needs review", es: "Necesita repaso" },
};

export function masteryLabel(state: MasteryState, lang: Lang): string {
  return MASTERY_LABELS[state][lang] ?? MASTERY_LABELS[state].en;
}

async function recentActivity(userId: string, days = 120): Promise<ActivityEvidenceRow[]> {
  return await db
    .prepare(
      "SELECT kind, path_id, detail, created_at FROM activity WHERE user_id = ? AND created_at > ? ORDER BY created_at DESC LIMIT 500",
    )
    .all(userId, Date.now() - days * 24 * 60 * 60 * 1000) as unknown as ActivityEvidenceRow[];
}

function activityEvidenceMap(rows: ActivityEvidenceRow[]) {
  const map = new Map<string, { correct: number; total: number; lastAt: number }>();
  for (const row of rows) {
    if (row.kind !== "activity_attempt" || !row.detail) continue;
    try {
      const data = JSON.parse(row.detail) as { milestoneId?: string; correct?: boolean; activityId?: string };
      if (!data.milestoneId) continue;
      const entry = map.get(data.milestoneId) ?? { correct: 0, total: 0, lastAt: 0 };
      entry.total += 1;
      if (data.correct) entry.correct += 1;
      entry.lastAt = Math.max(entry.lastAt, row.created_at);
      map.set(data.milestoneId, entry);
    } catch {
      // Ignore older or malformed activity details.
    }
  }
  return map;
}

interface MasteryInputs {
  progress: ProgressRow[];
  memory: Map<string, MemoryItem>;
  activity: Map<string, { correct: number; total: number; lastAt: number }>;
  portfolioProjectIds: Set<string>;
  submittedProjectIds: Set<string>;
  profile: Profile;
}

async function loadInputs(userId: string): Promise<MasteryInputs> {
  const progress = await getProgress(userId);
  await ensureMemoryItems(userId, progress);
  const memory = new Map((await getMemoryItems(userId)).map((item) => [item.item_id, item]));
  const activity = activityEvidenceMap(await recentActivity(userId));
  const portfolioProjectIds = new Set((await listPortfolio(userId)).map((entry) => entry.project_id));
  const submittedProjectIds = new Set(
    (
      await db
        .prepare("SELECT DISTINCT project_id FROM project_submissions WHERE user_id = ?")
        .all(userId) as unknown as { project_id: string }[]
    ).map((row) => row.project_id),
  );
  return { progress, memory, activity, portfolioProjectIds, submittedProjectIds, profile: await getProfile(userId) };
}

function linkedMilestones(concept: KnowledgeConcept) {
  const ids = new Set(concept.milestoneIds ?? []);
  if (concept.skillIds?.length) {
    for (const path of paths) {
      for (const milestone of allMilestones(path)) {
        if (milestone.skills.some((skill) => concept.skillIds!.includes(skill))) ids.add(milestone.id);
      }
    }
  }
  return [...ids]
    .map((id) => findMilestone(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
}

function calculateConcept(concept: KnowledgeConcept, inputs: MasteryInputs, now: number): ConceptMastery {
  const links = linkedMilestones(concept);
  const rows = links
    .map((link) => inputs.progress.find((row) => row.milestone_id === link.milestone.id))
    .filter((row): row is ProgressRow => Boolean(row));
  const completed = rows.filter((row) => row.status === "completed");
  const attempted = rows.length > 0 || Boolean(inputs.activity.get(links[0]?.milestone.id ?? ""));
  const labels: { en: string; es: string }[] = [];

  // Lesson evidence is capped: one completed milestone cannot prove mastery.
  const lessonScore = completed.length
    ? Math.min(35, 20 + (Math.max(...completed.map((row) => row.score)) / 100) * 15)
    : rows.length
      ? 4
      : 0;
  if (completed.length) labels.push({ en: "Lesson task passed checks", es: "Tarea de lección aprobada" });

  // Exercise evidence: correct attempts on validated activities.
  let correctAttempts = 0;
  let totalAttempts = 0;
  for (const link of links) {
    const entry = inputs.activity.get(link.milestone.id);
    if (entry) {
      correctAttempts += entry.correct;
      totalAttempts += entry.total;
    }
  }
  const practiceScore = Math.min(20, correctAttempts * 6);
  if (totalAttempts > 0) {
    labels.push({
      en: `${correctAttempts} of ${totalAttempts} practice questions correct`,
      es: `${correctAttempts} de ${totalAttempts} preguntas de práctica correctas`,
    });
  }

  // Explanation evidence: a real written reflection on a linked completed lesson.
  const explanations = completed.filter((row) => (row.reflection ?? "").trim().length >= 40);
  const explanationScore = explanations.length ? 10 : 0;
  if (explanations.length) labels.push({ en: "Explained the idea in your own words", es: "Explicaste la idea con tus palabras" });

  // Project evidence: a submitted project or a published portfolio entry.
  let applicationScore = 0;
  let hasProjectComplete = false;
  for (const link of links) {
    const projectId = link.project.id;
    const stats = projectProgress(link.project, inputs.progress);
    const complete = stats.total > 0 && stats.completed === stats.total;
    if (complete && (inputs.portfolioProjectIds.has(projectId) || inputs.submittedProjectIds.has(projectId))) {
      applicationScore = 20;
      hasProjectComplete = true;
    } else if (inputs.submittedProjectIds.has(projectId)) {
      applicationScore = Math.max(applicationScore, 9);
    }
  }
  if (hasProjectComplete) labels.push({ en: "Applied in a submitted project", es: "Aplicado en un proyecto entregado" });
  else if (applicationScore > 0) labels.push({ en: "Draft project submitted for review", es: "Borrador de proyecto entregado para revisión" });

  // Delayed review evidence.
  let reviewScore = 0;
  let nextReviewAt: number | null = null;
  let overdue = false;
  let lastGrade: string | null = null;
  let hasReview = false;
  for (const link of links) {
    const item = inputs.memory.get(link.milestone.id);
    if (!item) continue;
    nextReviewAt = nextReviewAt === null ? item.due_at : Math.min(nextReviewAt, item.due_at);
    if (item.last_reviewed_at) {
      hasReview = true;
      lastGrade = item.last_grade;
      if (item.due_at <= now && item.interval_days >= 1) overdue = true;
      const base = item.last_grade === "good" ? 12 : item.last_grade === "easy" ? 15 : item.last_grade === "hard" ? 8 : 0;
      reviewScore = Math.max(reviewScore, Math.min(15, base + Math.min(3, Math.max(0, item.repetitions - 1))));
    } else if (item.due_at <= now && rowIsOld(item, now)) {
      overdue = true;
    }
  }
  if (hasReview) labels.push({ en: "Reviewed after a delay", es: "Repasado después de un intervalo" });
  if (overdue) labels.push({ en: "Memory check is due", es: "Toca repasar para recordar" });
  if (overdue && lastGrade !== "again") reviewScore = Math.min(reviewScore, 4);

  const raw = lessonScore + practiceScore + explanationScore + applicationScore + reviewScore;
  const score = Math.round(Math.max(0, Math.min(100, raw)));

  let state: MasteryState;
  if (overdue) state = "needs_review";
  else if (
    score >= 70 &&
    completed.length > 0 &&
    correctAttempts > 0 &&
    hasReview &&
    !overdue
  ) {
    state = "demonstrated";
  } else if (completed.length > 0 || score >= 30) state = "practiced";
  else if (attempted) state = "learning";
  else state = "not_started";

  return {
    concept,
    state,
    score,
    evidence: {
      lesson: Math.round(lessonScore),
      practice: practiceScore,
      explanation: explanationScore,
      application: applicationScore,
      review: Math.round(reviewScore),
    },
    evidenceLabels: labels,
    nextReviewAt,
    overdue,
    completedLesson: completed.length > 0,
    attempted,
  };
}

function rowIsOld(item: MemoryItem, now: number) {
  // A first review is considered due after 24 hours; an item with no reviews
  // is never labelled "needs review" before the learner has had time to return.
  return now - item.created_at > 24 * 60 * 60 * 1000;
}

export function conceptMasteryFor(inputs: MasteryInputs, now = Date.now()): ConceptMastery[] {
  return KNOWLEDGE_CONCEPTS.map((concept) => calculateConcept(concept, inputs, now));
}

export async function adaptiveSnapshot(userId: string) {
  const inputs = await loadInputs(userId);
  const now = Date.now();
  const mastery = conceptMasteryFor(inputs, now);
  const diagnostics = await listDiagnostics(userId);
  const memory = [...inputs.memory.values()];
  const enrolledIds = await getEnrollments(userId);
  return { inputs, now, mastery, diagnostics, memory, enrolledIds };
}

export async function masteryForPath(userId: string, pathId: string): Promise<ConceptMastery[]> {
  const inputs = await loadInputs(userId);
  return conceptMasteryFor(inputs)
    .filter((entry) => entry.concept.pathId === pathId)
    .sort((a, b) => a.concept.id.localeCompare(b.concept.id));
}

export async function knowledgeBySubject(userId: string) {
  const snapshot = await adaptiveSnapshot(userId);
  return KNOWLEDGE_SUBJECTS.map((subject) => ({
    subject,
    concepts: snapshot.mastery.filter((entry) => entry.concept.subject === subject.id),
  }));
}

// ---------------------------------------------------------------------------
// NextBestLearningAction
// ---------------------------------------------------------------------------

export interface NextAction {
  kind: "review" | "lesson" | "practice" | "project" | "diagnostic" | "explore";
  title: Localized;
  reason: Localized;
  href: string;
  minutes: number;
  cta: Localized;
  pathId?: string;
  milestoneId?: string;
}

export async function nextBestAction(userId: string): Promise<NextAction> {
  const inputs = await loadInputs(userId);
  const profile = inputs.profile;
  const now = Date.now();
  const mastery = conceptMasteryFor(inputs, now);
  const enrolledIds = await getEnrollments(userId);
  const enrolled = enrolledIds.map(getPath).filter((path): path is NonNullable<typeof path> => Boolean(path));
  const due = [...inputs.memory.values()].filter((item) => item.due_at <= now);
  const overdueConcepts = mastery.filter((entry) => entry.overdue || entry.state === "needs_review");
  const dailyMinutes = Math.max(10, profile.minutes_per_day || 30);

  // 1. An overdue memory check comes first: without it, later lessons fade.
  if (overdueConcepts.length > 0 && due.length > 0) {
    const first = overdueConcepts[0];
    const item = due.find((entry) => first.concept.milestoneIds?.includes(entry.item_id));
    return {
      kind: "review",
      title: { en: "Review before you move on", es: "Repasa antes de avanzar" },
      reason: {
        en: `Your memory for ${first.concept.label.en} is due. A short review protects what you already learned.`,
        es: `Toca repasar ${first.concept.label.es}. Un repaso corto protege lo que ya aprendiste.`,
      },
      href: "/review",
      minutes: Math.min(15, Math.max(5, due.length * 3)),
      cta: { en: "Start review", es: "Empezar repaso" },
      milestoneId: item?.item_id,
    };
  }

  // 2. If a completed concept has weak exercise evidence, recommend short practice.
  const weak = mastery.find(
    (entry) =>
      entry.state === "practiced" &&
      entry.evidence.practice < 12 &&
      entry.concept.pathId &&
      enrolledIds.includes(entry.concept.pathId) &&
      entry.concept.milestoneIds?.length,
  );
  const primaryPath = enrolled.find((path) => !pathProgress(path, inputs.progress).finished) ?? enrolled[0];
  const primaryStats = primaryPath ? pathProgress(primaryPath, inputs.progress) : null;
  const next = primaryStats?.next ?? null;

  if (weak && next && weak.concept.milestoneIds && weak.concept.milestoneIds.length > 0) {
    const linked = findMilestone(weak.concept.milestoneIds[0]);
    if (linked && linked.path.id === primaryPath?.id) {
      return {
        kind: "practice",
        title: {
          en: `Strengthen ${weak.concept.label.en}`,
          es: `Refuerza ${weak.concept.label.es}`,
        },
        reason: {
          en: `You finished the lesson, but your practice evidence for this idea is still thin. One short activity will help before you rely on it in ${next.title.en}.`,
          es: `Terminaste la lección, pero tu evidencia de práctica de esta idea aún es poca. Una actividad corta te ayudará antes de usarla en ${next.title.es}.`,
        },
        href: `/learn/${linked.path.id}/${linked.milestone.id}`,
        minutes: Math.min(12, linked.milestone.minutes),
        cta: { en: "Practise this idea", es: "Practicar esta idea" },
        pathId: linked.path.id,
        milestoneId: linked.milestone.id,
      };
    }
  }

  // 3. Next milestone in the active path. If it is long and reviews are due, suggest reviews.
  if (primaryPath && next) {
    if (due.length >= 2 && next.minutes > dailyMinutes * 1.5) {
      return {
        kind: "review",
        title: { en: "Your knowledge needs a little practice", es: "Tu conocimiento necesita un poco de práctica" },
        reason: {
          en: `You have ${due.length} short reviews due and about ${dailyMinutes} minutes today. Clear the reviews now and start “${next.title.en}” when you have more time.`,
          es: `Tienes ${due.length} repasos cortos pendientes y unos ${dailyMinutes} minutos hoy. Haz los repasos ahora y empieza “${next.title.es}” cuando tengas más tiempo.`,
        },
        href: "/review",
        minutes: Math.min(15, Math.max(5, due.length * 3)),
        cta: { en: "Open daily review", es: "Abrir repaso diario" },
      };
    }
    const skillWhy = next.skills
      .map((skillId) => primaryPath.skills.find((skill) => skill.id === skillId))
      .find(Boolean)?.why;
    return {
      kind: "lesson",
      title: next.title,
      reason: {
        en: `This is your next step in ${primaryPath.title.en}${next.prerequisites?.length ? " because it builds on the idea you just practised" : ""}. ${skillWhy?.en ?? next.building.en}`,
        es: `Este es tu siguiente paso en ${primaryPath.title.es}${next.prerequisites?.length ? " porque se apoya en la idea que acabas de practicar" : ""}. ${skillWhy?.es ?? next.building.es}`,
      },
      href: `/learn/${primaryPath.id}/${next.id}`,
      minutes: next.minutes,
      cta: { en: "Continue lesson", es: "Continuar lección" },
      pathId: primaryPath.id,
      milestoneId: next.id,
    };
  }

  // 4. Completed project without a submission: send to the project workspace.
  for (const path of enrolled) {
    for (const stage of path.stages) {
      const stats = projectProgress(stage.project, inputs.progress);
      if (stats.total > 0 && stats.completed === stats.total) {
        const submission = await getLatestSubmission(userId, stage.project.id);
        const draft = await getProjectDraft(userId, stage.project.id);
        if (!submission && (draft || stats.completed === stats.total)) {
          return {
            kind: "project",
            title: {
              en: `Submit “${stage.project.title.en}”`,
              es: `Entrega “${stage.project.title.es}”`,
            },
            reason: {
              en: "You finished every milestone. Submit your project and check it against the rubric to add real evidence to your portfolio.",
              es: "Terminaste todos los hitos. Entrega tu proyecto y revísalo con la rúbrica para añadir evidencia real a tu portafolio.",
            },
            href: `/workspace/${stage.project.id}#submission`,
            minutes: 20,
            cta: { en: "Open project workspace", es: "Abrir espacio del proyecto" },
            pathId: path.id,
          };
        }
      }
    }
  }

  // 5. Due reviews without anything else urgent.
  if (due.length > 0) {
    return {
      kind: "review",
      title: { en: "Your knowledge needs a little practice", es: "Tu conocimiento necesita un poco de práctica" },
      reason: {
        en: `${due.length} concept${due.length === 1 ? "" : "s"} you learned recently are ready for a short review.`,
        es: `${due.length} concepto${due.length === 1 ? "" : "s"} que aprendiste recientemente están listos para un repaso corto.`,
      },
      href: "/review",
      minutes: Math.min(15, Math.max(5, due.length * 3)),
      cta: { en: "Start review", es: "Empezar repaso" },
    };
  }

  // 6. A fresh learner with no diagnostic yet: offer the optional starting point check.
  if (primaryPath && primaryStats && primaryStats.started === 0) {
    const hasDiagnostic = Boolean(
      (await db
        .prepare("SELECT 1 FROM diagnostic_attempts WHERE user_id = ? AND path_id = ?")
        .get(userId, primaryPath.id)),
    );
    if (!hasDiagnostic) {
      return {
        kind: "diagnostic",
        title: { en: "Find your starting point", es: "Encuentra tu punto de partida" },
        reason: {
          en: `A short optional check for ${primaryPath.title.en} suggests where to begin. You can skip it and start the first lesson.`,
          es: `Una revisión corta y opcional de ${primaryPath.title.es} sugiere dónde empezar. Puedes saltarla e iniciar la primera lección.`,
        },
        href: `/diagnostic/${primaryPath.id}`,
        minutes: 5,
        cta: { en: "Take the check", es: "Hacer la revisión" },
        pathId: primaryPath.id,
      };
    }
  }

  return {
    kind: "explore",
    title: { en: "Choose a project to build", es: "Elige un proyecto para construir" },
    reason: {
      en: "You have no next step in an active path. Explore a project that connects to a goal you care about.",
      es: "No tienes un siguiente paso en una ruta activa. Explora un proyecto conectado con una meta que te importe.",
    },
    href: "/paths",
    minutes: 15,
    cta: { en: "Explore paths", es: "Explorar rutas" },
  };
}

// ---------------------------------------------------------------------------
// Weekly reflection (private, never comparative)
// ---------------------------------------------------------------------------

export async function weeklyReflection(userId: string) {
  const since = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const inputs = await loadInputs(userId);
  const mastery = conceptMasteryFor(inputs);
  const completed = inputs.progress.filter((row) => row.status === "completed" && row.updated_at >= since);
  const newDemonstrated = mastery.filter(
    (entry) => entry.state === "demonstrated" || entry.completedLesson,
  );
  const activity = await recentActivity(userId, 7);
  const activityAttempts = activity.filter((row) => row.kind === "activity_attempt").length;
  const projectAdvanced = new Set<string>();
  for (const row of completed) {
    const found = findMilestone(row.milestone_id);
    if (found) projectAdvanced.add(found.project.id);
  }
  for (const row of activity) {
    if (row.kind === "project_draft" || row.kind === "project_submitted") {
      try {
        const detail = JSON.parse(row.detail ?? "{}") as { projectId?: string };
        if (detail.projectId) projectAdvanced.add(detail.projectId);
      } catch {
        // ignore
      }
    }
  }
  const drafts = await db
    .prepare("SELECT project_id FROM project_drafts WHERE user_id = ? AND updated_at >= ?")
    .all(userId, since) as unknown as { project_id: string }[];
  for (const row of drafts) projectAdvanced.add(row.project_id);
  const lessonReflection = completed.filter((row) => (row.reflection ?? "").trim().length >= 20).length;
  const skills = [...new Set(completed.flatMap((row) => findMilestone(row.milestone_id)?.milestone.skills ?? []))].map(
    (skillId) => ({ id: skillId, label: skillLabel(skillId) }),
  );
  return {
    since,
    concepts: newDemonstrated.length,
    conceptsDemonstrated: mastery.filter((entry) => entry.state === "demonstrated").length,
    milestonesCompleted: completed.length,
    activityAttempts,
    lessonReflections: lessonReflection,
    projectsAdvanced: [...projectAdvanced].map((id) => ({
      id,
      title:
        PROJECT_BRIEFS.find((brief) => brief.projectId === id)?.category ??
        { en: id, es: id },
    })),
    skills,
    reviewActions: [...inputs.memory.values()].filter((item) => (item.last_reviewed_at ?? 0) >= since).length,
  };
}

// ---------------------------------------------------------------------------
// Active projects summary for MyLearningHome
// ---------------------------------------------------------------------------

export async function activeProjects(userId: string, lang: Lang) {
  const inputs = await loadInputs(userId);
  const result: {
    id: string;
    title: string;
    deliverable: string;
    completed: number;
    total: number;
    percent: number;
    nextMilestoneId: string | null;
    nextMilestoneTitle: string | null;
    submissionScore: number | null;
    hasDraft: boolean;
    href: string;
  }[] = [];
  for (const path of paths) {
    if (!inputs.progress.some((row) => row.path_id === path.id)) continue;
    for (const stage of path.stages) {
      const stats = projectProgress(stage.project, inputs.progress);
      const started = stage.project.milestones.some((milestone) =>
        inputs.progress.some((row) => row.milestone_id === milestone.id),
      );
      if (stats.completed === 0 && !started) continue;
      const submission = await getLatestSubmission(userId, stage.project.id);
      const draft = await getProjectDraft(userId, stage.project.id);
      const next = stage.project.milestones.find((milestone) => !inputs.progress.some((row) => row.milestone_id === milestone.id && row.status === "completed"));
      result.push({
        id: stage.project.id,
        title: stage.project.title[lang] ?? stage.project.title.en,
        deliverable: stage.project.deliverable[lang] ?? stage.project.deliverable.en,
        completed: stats.completed,
        total: stats.total,
        percent: stats.percent,
        nextMilestoneId: next?.id ?? null,
        nextMilestoneTitle: next ? next.title[lang] ?? next.title.en : null,
        submissionScore: submission ? submission.total_score : null,
        hasDraft: Boolean(draft),
        href: `/workspace/${stage.project.id}`,
      });
    }
  }
  return result.slice(0, 4);
}

export async function relevantOpportunities(userId: string) {
  const saved = new Set(await listSavedOpportunities(userId));
  return { saved: [...saved] };
}

export function projectBriefFor(projectId: string) {
  return briefForProject(projectId);
}

export function subjectLabel(subjectId: string, lang: Lang): string {
  const subject = KNOWLEDGE_SUBJECTS.find((item) => item.id === subjectId);
  return subject ? subject.label[lang] ?? subject.label.en : subjectId;
}
