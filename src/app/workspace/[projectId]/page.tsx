import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getProfile, getProgress } from "@/lib/db";
import { findProject, isUnlocked, skillLabel } from "@/lib/curriculum";
import { getLatestSubmission, getProjectDraft, latestDiagnostic } from "@/lib/learning-store";
import { AppShell } from "@/components/AppShell";
import { WorkspaceEditor } from "@/components/WorkspaceEditor";
import { pick, t, type Lang } from "@/lib/i18n";

export default async function WorkspacePage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const found = findProject(projectId);
  if (!found) notFound();

  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const progress = await getProgress(user.id);
  const diagnosticStart = (await latestDiagnostic(user.id, found.path.id))?.recommended_milestone ?? null;
  const first = found.project.milestones[0];
  const language = first.handsOn.language;
  const skills = [...new Set(found.project.milestones.flatMap((m) => m.skills))];
  const draftRow = await getProjectDraft(user.id, found.project.id);
  let initialDraft: { files: { name: string; content: string }[]; updatedAt: number } | null = null;
  if (draftRow) {
    try {
      const parsed = JSON.parse(draftRow.files_json) as { name: string; content: string }[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        initialDraft = { files: parsed, updatedAt: draftRow.updated_at };
      }
    } catch {
      // Ignore a malformed draft; the editor can still start from the template.
    }
  }
  const submissionRow = await getLatestSubmission(user.id, found.project.id);
  let initialSubmission: {
    deliverable: string;
    reflection: string;
    totalScore: number;
    feedback: { label: string; level: number; auto: boolean; feedback: string; weight?: number }[];
    note?: string;
  } | null = null;
  if (submissionRow) {
    try {
      const feedback = JSON.parse(submissionRow.feedback_json) as {
        label: string;
        level: number;
        auto: boolean;
        feedback: string;
        weight?: number;
      }[];
      initialSubmission = {
        deliverable: submissionRow.deliverable ?? "",
        reflection: submissionRow.reflection ?? "",
        totalScore: submissionRow.total_score,
        feedback: Array.isArray(feedback) ? feedback : [],
        note:
          lang === "es"
            ? "Esta evaluación combina comprobaciones automáticas con tu autoevaluación. No fue revisada por un docente."
            : "This evaluation combines automatic checks with your self-assessment. It was not reviewed by an educator.",
      };
    } catch {
      // Ignore malformed stored feedback; the learner can submit again.
    }
  }
  const checklist = found.project.milestones.map((milestone) => {
    const done = progress.some((row) => row.milestone_id === milestone.id && row.status === "completed");
    const unlocked = isUnlocked(found.path, milestone.id, progress, diagnosticStart);
    return {
      id: milestone.id,
      title: pick(milestone.title, lang),
      done,
      unlocked,
      href: `/learn/${found.path.id}/${milestone.id}`,
      minutes: milestone.minutes,
    };
  });

  const mainFileName =
    language === "html"
      ? "index.html"
      : language === "python"
        ? "expense.py"
        : language === "javascript"
          ? "analysis.js"
          : language === "writing"
            ? "writing.md"
            : "worksheet.md";
  const initialFiles = [
    { name: mainFileName, content: first.handsOn.starter },
    {
      name: "notes.md",
      content: `# ${found.project.title.en}\n\n${found.project.deliverable.en}\n`,
    },
  ];

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        <nav aria-label={t(lang, "nav.breadcrumb")} className="mono tiny" style={{ color: "var(--ink-3)" }}>
          <Link href={`/paths/${found.path.id}`} style={{ textDecoration: "none" }}>
            {pick(found.path.title, lang)}
          </Link>{" "}
          /{" "}
          <Link href={`/projects/${found.project.id}`} style={{ textDecoration: "none" }}>
            {pick(found.project.title, lang)}
          </Link>
        </nav>

        <header className="row-between">
          <div>
            <p className="eyebrow">{t(lang, "workspace.title")}</p>
            <h1 style={{ fontSize: "clamp(1.7rem, 3.4vw, 2.4rem)", marginTop: "0.4rem" }}>
              {pick(found.project.title, lang)}
            </h1>
          </div>
          <span className="chip">
            {language === "worksheet"
              ? lang === "es" ? "HOJA DE TRABAJO" : "WORKSHEET"
              : language === "writing"
                ? lang === "es" ? "ESCRITURA" : "WRITING"
                : language.toUpperCase()}
          </span>
        </header>

        <div className="workspace-grid">
          <aside className="workspace-brief stack">
            <section>
              <p className="eyebrow">{t(lang, "project.objective")}</p>
              <p className="small" style={{ marginTop: "0.45rem", color: "var(--ink-2)" }}>
                {pick(found.project.objective, lang)}
              </p>
            </section>
            <section>
              <p className="eyebrow">{t(lang, "project.deliverable")}</p>
              <p className="small" style={{ marginTop: "0.45rem", color: "var(--ink-2)" }}>
                {pick(found.project.deliverable, lang)}
              </p>
            </section>
            <section>
              <p className="eyebrow" style={{ marginBottom: "0.4rem" }}>
                {t(lang, "paths.milestones")}
              </p>
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {found.project.milestones.map((milestone, index) => {
                  const done = progress.some(
                    (p) => p.milestone_id === milestone.id && p.status === "completed",
                  );
                  const unlocked = isUnlocked(found.path, milestone.id, progress, diagnosticStart);
                  return (
                    <li key={milestone.id} style={{ borderBottom: "1px solid var(--rule-soft)" }}>
                      <Link
                        href={unlocked || done ? `/learn/${found.path.id}/${milestone.id}` : `/paths/${found.path.id}`}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1.6rem 1fr",
                          gap: "0.4rem",
                          padding: "0.45rem 0",
                          textDecoration: "none",
                          color: unlocked || done ? "var(--ink)" : "var(--ink-3)",
                          fontSize: "0.85rem",
                        }}
                      >
                        <span className="mono" style={{ fontSize: "0.62rem", color: done ? "var(--forest)" : "var(--ink-3)" }}>
                          {done ? "✓" : String(index + 1).padStart(2, "0")}
                        </span>
                        <span>{pick(milestone.title, lang)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
            <section>
              <p className="eyebrow" style={{ marginBottom: "0.35rem" }}>
                {t(lang, "project.skills")}
              </p>
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }} className="stack">
                {skills.map((skillId) => (
                  <li className="small muted" key={skillId}>
                    {pick(skillLabel(skillId), lang)}
                  </li>
                ))}
              </ul>
            </section>
            <Link className="btn btn-sm btn-quiet" href={`/tutor?milestone=${first.id}`} style={{ justifySelf: "start" }}>
              {t(lang, "nav.tutor")} →
            </Link>
          </aside>

          <div className="stack">
            <p className="tiny muted">
              {lang === "es"
                ? "Tus archivos se guardan primero en este dispositivo y luego se sincronizan con tu cuenta. Si falla la conexión, no se pierde nada."
                : "Your files are saved on this device first and then synced to your account. If the connection fails, nothing is lost."}
            </p>
            <WorkspaceEditor
              projectId={found.project.id}
              language={language}
              initialFiles={initialFiles}
              initialDraft={initialDraft}
              initialSubmission={initialSubmission}
              milestones={checklist}
              lang={lang}
            />
          </div>
        </div>
      </div>
    </AppShell>
  );
}
