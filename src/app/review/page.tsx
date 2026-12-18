import { requireUser } from "@/lib/auth";
import { getProfile, getProgress } from "@/lib/db";
import { findMilestone } from "@/lib/curriculum";
import { getActivities } from "@/content/activities";
import {
  dueMemoryItems,
  ensureMemoryItems,
  getMemoryItems,
} from "@/lib/learning-store";
import { AppShell } from "@/components/AppShell";
import { JourneyHero } from "@/components/ui/JourneyHero";
import { DailyReviewSession, type ReviewQueueItem } from "@/components/DailyReviewSession";
import { pick, type Lang } from "@/lib/i18n";
import { nowMs } from "@/lib/time";

export const metadata = { title: "Daily review" };

export default async function ReviewPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const progress = await getProgress(user.id);
  await ensureMemoryItems(user.id, progress);
  const now = nowMs();
  const due = await dueMemoryItems(user.id, now);
  const allItems = await getMemoryItems(user.id);

  const queue: ReviewQueueItem[] = [];
  for (const item of due) {
    if (queue.length >= 4) break;
    const found = findMilestone(item.item_id);
    if (!found) continue;
    const { milestone: m, path } = found;
    const cards: ReviewQueueItem["cards"] = [];
    if (m.theory[0]) {
      cards.push({
        id: `${m.id}-recall`,
        kind: "flashcard",
        prompt: es
          ? `Sin mirar: ¿qué sabes de «${pick(m.theory[0].heading, lang)}»?`
          : `Without looking: what do you remember about “${pick(m.theory[0].heading, lang)}”?`,
        reference: pick(m.theory[0].body, lang),
        note: es
          ? "Explica la idea con tus palabras; no necesitas las mismas palabras de la lección."
          : "Explain the idea in your own words; you do not need the exact lesson wording.",
      });
    }
    const activity = getActivities(m.id).find((entry) => entry.type !== "project_submission");
    if (activity) {
      cards.push({
        id: `${m.id}-application`,
        kind: "application",
        prompt: pick(activity.prompt, lang),
        reference: pick(activity.explanation, lang),
        note: es
          ? "Revisa el razonamiento, no solo el resultado."
          : "Check the reasoning, not only the result.",
      });
    } else {
      cards.push({
        id: `${m.id}-application`,
        kind: "application",
        prompt: es
          ? `Aplica lo que aprendiste: ${pick(m.problem, lang)}`
          : `Apply what you learned: ${pick(m.problem, lang)}`,
        reference: m.criteria.map((criterion) => `• ${pick(criterion, lang)}`).join("\n"),
        note: es
          ? "Compara tu plan con los criterios de la lección."
          : "Compare your plan with the lesson criteria.",
      });
    }
    queue.push({
      itemId: item.item_id,
      pathId: path.id,
      pathTitle: pick(path.title, lang),
      milestoneId: m.id,
      milestoneTitle: pick(m.title, lang),
      minutes: m.minutes,
      overdue: item.due_at < now - 24 * 60 * 60 * 1000,
      cards,
    });
  }

  const upcoming = allItems
    .filter((item) => item.due_at > now)
    .map((item) => {
      const found = findMilestone(item.item_id);
      return found ? { title: pick(found.milestone.title, lang), dueAt: item.due_at } : null;
    })
    .filter((entry): entry is { title: string; dueAt: number } => Boolean(entry))
    .sort((a, b) => a.dueAt - b.dueAt);

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        <JourneyHero
          art="practice"
          eyebrow={es ? "Repaso diario" : "Daily review"}
          title={es ? "Recuerda un poco, con calma." : "Remember a little, calmly."}
          description={
            es
              ? "La memoria necesita práctica espaciada. Repasa conceptos ya aprendidos durante 5 a 15 minutos."
              : "Memory needs spaced practice. Review concepts you already learned for 5 to 15 minutes."
          }
        />
        <DailyReviewSession
          lang={lang}
          items={queue}
          upcoming={upcoming}
          remainingDue={Math.max(0, due.length - queue.length)}
          totalDue={due.length}
          now={now}
        />
        <p className="tiny muted" style={{ maxWidth: "60ch" }}>
          {es
            ? "Los repasos se programan según tu fecha anterior, dificultad, aciertos, confianza e historial. No son una medida de inteligencia."
            : "Reviews are scheduled by your previous date, difficulty, correctness, confidence and history. They are not a measure of intelligence."}
        </p>
      </div>
    </AppShell>
  );
}
