import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/db";
import { allMilestones, getPath } from "@/lib/curriculum";
import { diagnosticForPath } from "@/content/diagnostics";
import { latestDiagnostic } from "@/lib/learning-store";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { LearningDiagnostic } from "@/components/LearningDiagnostic";
import { pick, type Lang } from "@/lib/i18n";

export const metadata = { title: "Starting point check" };

export default async function DiagnosticPage({
  params,
  searchParams,
}: {
  params: Promise<{ pathId: string }>;
  searchParams: Promise<{ onboarding?: string }>;
}) {
  const { pathId } = await params;
  const path = getPath(pathId);
  if (!path) notFound();
  const { onboarding } = await searchParams;
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const milestones = allMilestones(path);
  const previous = await latestDiagnostic(user.id, pathId);

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg" style={{ maxWidth: "52rem" }}>
        <nav aria-label={es ? "Ruta de navegación" : "Breadcrumb"} className="small muted">
          <Link href="/paths" style={{ color: "inherit" }}>{es ? "Explorar" : "Explore"}</Link> /{" "}
          <Link href={`/paths/${path.id}`} style={{ color: "inherit" }}>{pick(path.title, lang)}</Link> /{" "}
          <span>{es ? "Revisión inicial" : "Starting check"}</span>
        </nav>
        <PageHeader
          eyebrow={es ? "Evaluación diagnóstica" : "Learning diagnostic"}
          title={es ? "Encuentra tu punto de partida." : "Find your starting point."}
          description={
            es
              ? "Una revisión corta y opcional para saber por dónde empezar con calma."
              : "A short, optional check to see where to begin comfortably."
          }
        />
        {onboarding ? (
          <p className="banner banner-ok">
            {es
              ? "Tu cuenta está lista. Este paso es opcional: puedes hacerlo o ir directo a tu ruta."
              : "Your account is ready. This step is optional: take it or go straight to your path."}
          </p>
        ) : null}
        <LearningDiagnostic
          lang={lang}
          pathId={path.id}
          pathTitle={pick(path.title, lang)}
          questions={diagnosticForPath(path.id)}
          onboarding={onboarding === "1"}
          firstMilestoneId={milestones[0]?.id ?? null}
          recommendedMilestoneId={previous?.recommended_milestone ?? null}
        />
      </div>
    </AppShell>
  );
}
