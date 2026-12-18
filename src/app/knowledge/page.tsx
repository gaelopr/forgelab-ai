import { requireUser } from "@/lib/auth";
import { getProfile, getProgress } from "@/lib/db";
import { knowledgeBySubject } from "@/lib/adaptive";
import { findMilestone, isUnlocked } from "@/lib/curriculum";
import { latestDiagnostic } from "@/lib/learning-store";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { KnowledgeMapView, type MapSubjectGroup } from "@/components/KnowledgeMapView";
import type { Lang } from "@/lib/i18n";

export const metadata = { title: "Knowledge map" };

export default async function KnowledgePage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const progress = await getProgress(user.id);
  const subjects = await knowledgeBySubject(user.id);

  // Compute lesson availability on the server so a locked link is never shown.
  const diagnosticCache = new Map<string, string | null>();
  async function diagnosticStart(pathId: string) {
    if (!diagnosticCache.has(pathId)) {
      diagnosticCache.set(pathId, (await latestDiagnostic(user.id, pathId))?.recommended_milestone ?? null);
    }
    return diagnosticCache.get(pathId) ?? null;
  }

  const groups: MapSubjectGroup[] = await Promise.all(
    subjects.map(async (group) => ({
    subject: {
      id: group.subject.id,
      label: group.subject.label,
      description: group.subject.description,
      pathId: group.subject.pathId,
    },
    concepts: await Promise.all(group.concepts.map(async (entry) => {
      let availableHref: string | null = null;
      let availability: "available" | "locked" | "unpublished" = "unpublished";
      let hasLocked = false;
      for (const milestoneId of entry.concept.milestoneIds ?? []) {
        const found = findMilestone(milestoneId);
        if (!found) continue;
        if (isUnlocked(found.path, milestoneId, progress, await diagnosticStart(found.path.id))) {
          availableHref = `/learn/${found.path.id}/${milestoneId}`;
          availability = "available";
          break;
        }
        hasLocked = true;
      }
      if (!availableHref && hasLocked) availability = "locked";
      return {
        concept: entry.concept,
        state: entry.state,
        score: entry.score,
        evidence: entry.evidence,
        evidenceLabels: entry.evidenceLabels,
        nextReviewAt: entry.nextReviewAt,
        overdue: entry.overdue,
        availableHref,
        availability,
      };
    })),
    })),
  );

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        <PageHeader
          eyebrow={es ? "Mapa de conocimiento" : "Knowledge map"}
          title={es ? "Lo que sabes hacer, con evidencia." : "What you can do, with evidence."}
          description={
            es
              ? "Cada concepto muestra su estado según tu trabajo real. Las relaciones indican qué conviene entender antes de seguir."
              : "Each concept shows a state based on your real work. Connections show what is useful to understand before moving on."
          }
        />
        <p className="banner">
          {es
            ? "Leer una lección no demuestra dominio. Esta estimación educativa usa práctica validada, explicación, proyecto y repaso; no es una nota ni una medida de inteligencia."
            : "Reading a lesson is not mastery. This educational estimate uses validated practice, explanation, a project and review; it is not a grade or a measure of intelligence."}
        </p>
        <KnowledgeMapView lang={lang} groups={groups} />
      </div>
    </AppShell>
  );
}
