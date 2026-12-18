import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getMilestoneProgress, getProfile, getProgress } from "@/lib/db";
import { allMilestones, getPath, isUnlocked } from "@/lib/curriculum";
import { latestDiagnostic } from "@/lib/learning-store";
import { AppShell } from "@/components/AppShell";
import { LessonView } from "@/components/LessonView";
import { pick, t, type Lang } from "@/lib/i18n";

export default async function LessonPage({
  params,
}: {
  params: Promise<{ pathId: string; milestoneId: string }>;
}) {
  const { pathId, milestoneId } = await params;
  const path = getPath(pathId);
  if (!path) notFound();
  const milestone = allMilestones(path).find((m) => m.id === milestoneId);
  if (!milestone) notFound();

  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const contentLang: Lang = profile.content_lang;
  const progress = await getProgress(user.id);
  const diagnosticStart = (await latestDiagnostic(user.id, pathId))?.recommended_milestone ?? null;
  if (!isUnlocked(path, milestone.id, progress, diagnosticStart)) redirect(`/paths/${pathId}`);

  const row = await getMilestoneProgress(user.id, milestone.id);
  const list = allMilestones(path);
  const index = list.findIndex((m) => m.id === milestone.id);
  const next = list[index + 1] ?? null;
  const project = path.stages.find((stage) => stage.project.milestones.some((m) => m.id === milestone.id))!.project;
  const skill = milestone.skills
    .map((skillId) => path.skills.find((item) => item.id === skillId))
    .find(Boolean);

  let savedCode = "";
  if (row?.evidence) {
    try {
      savedCode = (JSON.parse(row.evidence) as { code?: string }).code ?? "";
    } catch {
      savedCode = "";
    }
  }

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        <nav aria-label={t(lang, "nav.breadcrumb")} className="mono tiny" style={{ color: "var(--ink-3)" }}>
          <Link href={`/paths/${path.id}`} style={{ textDecoration: "none" }}>
            {pick(path.title, lang)}
          </Link>{" "}
          /{" "}
          <Link href={`/projects/${project.id}`} style={{ textDecoration: "none" }}>
            {pick(project.title, lang)}
          </Link>
        </nav>

        <header>
          <p className="eyebrow">
            {lang === "es" ? "Hito" : "Milestone"} {String(index + 1).padStart(2, "0")} ·{" "}
            {milestone.minutes} {t(lang, "common.minutes")} ·{" "}
            {milestone.offline ? t(lang, "common.offlineReady") : t(lang, "common.onlineOnly")}
          </p>
          <h1 style={{ fontSize: "clamp(1.9rem, 4vw, 2.9rem)", marginTop: "0.5rem", maxWidth: "22ch" }}>
            {pick(milestone.title, lang)}
          </h1>
          <p className="lede" style={{ marginTop: "0.8rem", maxWidth: "56ch" }}>
            {pick(milestone.building, lang)}
          </p>
        </header>

        <LessonView
          milestone={milestone}
          pathId={path.id}
          projectId={project.id}
          lang={lang}
          contentLang={contentLang}
          nextMilestoneId={next?.id ?? null}
          nextMilestoneTitle={next ? pick(next.title, lang) : null}
          alreadyCompleted={row?.status === "completed"}
          savedCode={savedCode}
          savedReflection={row?.reflection ?? ""}
          lowBandwidth={Boolean(profile.low_bandwidth)}
          skillWhy={skill?.why ?? milestone.problem}
        />
      </div>
    </AppShell>
  );
}
