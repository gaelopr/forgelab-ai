import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getProfile, getProgress } from "@/lib/db";
import { findProject, isUnlocked, projectProgress, skillLabel } from "@/lib/curriculum";
import { latestDiagnostic } from "@/lib/learning-store";
import { AppShell } from "@/components/AppShell";
import { Trail } from "@/components/Trail";
import { briefForProject } from "@/content/projects";
import { pick, t, type Lang } from "@/lib/i18n";

export default async function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const found = findProject(projectId);
  if (!found) notFound();

  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const progress = await getProgress(user.id);
  const stats = projectProgress(found.project, progress);
  const skills = [...new Set(found.project.milestones.flatMap((m) => m.skills))];
  const milestones = found.project.milestones;
  const doneIds = progress.filter((p) => p.status === "completed").map((p) => p.milestone_id);
  const brief = briefForProject(found.project.id);
  const es = lang === "es";
  const diagnosticStart = (await latestDiagnostic(user.id, found.path.id))?.recommended_milestone ?? null;

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        <nav aria-label={t(lang, "nav.breadcrumb")} className="mono tiny" style={{ color: "var(--ink-3)" }}>
          <Link href={`/paths/${found.path.id}`} style={{ textDecoration: "none" }}>
            {pick(found.path.title, lang)}
          </Link>{" "}
          / {pick(found.project.title, lang)}
        </nav>

        <header>
          <p className="eyebrow">{lang === "es" ? "Resumen del proyecto" : "Project brief"}</p>
          <h1 style={{ fontSize: "clamp(2.1rem, 4.4vw, 3.2rem)", marginTop: "0.6rem", maxWidth: "22ch" }}>
            {pick(found.project.title, lang)}
          </h1>
          <div className="row" style={{ marginTop: "1.2rem", gap: "0.5rem", flexWrap: "wrap" }}>
            <span className="chip">
              {stats.completed}/{stats.total} {t(lang, "paths.milestones")}
            </span>
            <span className="chip">{stats.percent}%</span>
            {brief ? <span className="chip">{brief.difficulty[lang]}</span> : null}
            {brief ? (
              <span className="chip">
                ≈ {brief.estimatedMinutes} {t(lang, "common.minutes")}
              </span>
            ) : null}
            {stats.completed === stats.total ? <span className="chip chip-ok">{t(lang, "common.completed")}</span> : null}
          </div>
          <div className="row" style={{ marginTop: "1.1rem", gap: "0.5rem", flexWrap: "wrap" }}>
            <Link className="btn btn-primary" href={`/workspace/${found.project.id}`}>
              {es ? "Abrir espacio de trabajo" : "Open project workspace"}
            </Link>
            <Link className="btn btn-quiet" href={`/tutor?milestone=${milestones[0].id}&mode=mentor`}>
              {es ? "Hablar con el mentor de proyecto" : "Talk to the project mentor"}
            </Link>
          </div>
        </header>

        <div className="split" style={{ borderTop: "1px solid var(--rule-strong)", paddingTop: "1.6rem" }}>
          {[
            { n: "01", label: t(lang, "project.problem"), body: pick(found.project.problem, lang) },
            { n: "02", label: t(lang, "project.objective"), body: pick(found.project.objective, lang) },
            { n: "03", label: t(lang, "project.deliverable"), body: pick(found.project.deliverable, lang) },
          ].map((item) => (
            <section key={item.n} style={{ display: "grid", gridTemplateColumns: "2.2rem 1fr", gap: "0.9rem" }}>
              <span className="mono" style={{ fontSize: "0.66rem", color: "var(--ink-3)" }}>
                {item.n}
              </span>
              <div>
                <h2 style={{ fontSize: "1.1rem" }}>{item.label}</h2>
                <p className="small" style={{ marginTop: "0.5rem", color: "var(--ink-2)" }}>
                  {item.body}
                </p>
              </div>
            </section>
          ))}
        </div>

        {brief ? (
          <section className="project-brief-grid" aria-label={es ? "Detalles del proyecto" : "Project details"}>
            <div className="plate">
              <div className="plate-head">
                <span className="eyebrow">{es ? "Materiales" : "Materials"}</span>
              </div>
              <div className="plate-body">
                <ul className="small" style={{ paddingLeft: "1.1rem", display: "grid", gap: "0.35rem" }}>
                  {brief.materials.map((item, index) => (
                    <li key={index}>{item[lang] ?? item.en}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="plate">
              <div className="plate-head">
                <span className="eyebrow">{es ? "Pasos del proyecto" : "Project steps"}</span>
              </div>
              <div className="plate-body">
                <ol className="small" style={{ paddingLeft: "1.1rem", display: "grid", gap: "0.35rem" }}>
                  {brief.steps.map((item, index) => (
                    <li key={index}>{item[lang] ?? item.en}</li>
                  ))}
                </ol>
              </div>
            </div>
            <div className="plate">
              <div className="plate-head">
                <span className="eyebrow">{es ? "Criterios de evaluación" : "Evaluation criteria"}</span>
              </div>
              <div className="plate-body">
                <ul className="small" style={{ display: "grid", gap: "0.45rem", listStyle: "none", padding: 0 }}>
                  {brief.rubric.map((criterion) => (
                    <li key={criterion.id}>
                      <strong>{criterion.label[lang] ?? criterion.label.en}</strong>{" "}
                      <span className="muted">({criterion.weight}%)</span>
                      <span className="muted" style={{ display: "block" }}>
                        {criterion.description[lang] ?? criterion.description.en}
                      </span>
                    </li>
                  ))}
                </ul>
                {brief.subjectiveNote ? (
                  <p className="tiny muted" style={{ marginTop: "0.6rem" }}>
                    {brief.subjectiveNote[lang] ?? brief.subjectiveNote.en}
                  </p>
                ) : null}
                <p className="tiny muted" style={{ marginTop: "0.4rem" }}>
                  {es
                    ? "La evaluación combina comprobaciones automáticas con tu autoevaluación. No fue revisada por un docente."
                    : "The evaluation combines automatic checks with your self-assessment. It was not reviewed by an educator."}
                </p>
              </div>
            </div>
            <div className="plate">
              <div className="plate-head">
                <span className="eyebrow">{es ? "Preguntas de reflexión" : "Reflection questions"}</span>
              </div>
              <div className="plate-body">
                <ul className="small" style={{ paddingLeft: "1.1rem", display: "grid", gap: "0.35rem" }}>
                  {brief.reflection.map((item, index) => (
                    <li key={index}>{item[lang] ?? item.en}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        ) : null}

        <section>
          <Trail milestones={milestones} currentId={null} doneIds={doneIds} lang={lang} height={84} />
        </section>

        <div className="dash-grid">
          <section aria-labelledby="milestones-heading">
            <div className="section-head">
              <div>
                <p className="eyebrow">{t(lang, "paths.milestones")}</p>
                <h2 id="milestones-heading" style={{ marginTop: "0.35rem" }}>
                  {lang === "es" ? "Cómo se construye" : "How it is built"}
                </h2>
              </div>
              <Link className="btn btn-sm" href={`/workspace/${found.project.id}`}>
                {t(lang, "project.workspace")}
              </Link>
            </div>
            <ol className="roadmap">
              {milestones.map((milestone, index) => {
                const row = progress.find((p) => p.milestone_id === milestone.id);
                const done = row?.status === "completed";
                const unlocked = isUnlocked(found.path, milestone.id, progress, diagnosticStart);
                return (
                  <li className="roadmap-item" key={milestone.id}>
                    <div className="roadmap-rail">
                      <span className="roadmap-dot" data-state={done ? "done" : unlocked ? "current" : undefined}>
                        {done ? "✓" : String(index + 1).padStart(2, "0")}
                      </span>
                      {index < milestones.length - 1 ? <span className="roadmap-line" /> : null}
                    </div>
                    <div className="roadmap-body stack" style={{ gap: "0.35rem" }}>
                      <h3 style={{ fontSize: "1.05rem" }}>{pick(milestone.title, lang)}</h3>
                      <p className="small muted">{pick(milestone.building, lang)}</p>
                      <div className="row" style={{ gap: "0.6rem" }}>
                        {unlocked || done ? (
                          <Link className="btn btn-sm" href={`/learn/${found.path.id}/${milestone.id}`}>
                            {done
                              ? lang === "es"
                                ? "Repasar"
                                : "Review"
                              : t(lang, "project.openMilestone")}
                          </Link>
                        ) : (
                          <span className="chip">{t(lang, "common.locked")}</span>
                        )}
                        <span className="mono" style={{ fontSize: "0.62rem", color: "var(--ink-3)" }}>
                          {milestone.minutes} {t(lang, "common.minutes").toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <aside className="dash-aside">
            <section>
              <p className="eyebrow">{t(lang, "project.skills")}</p>
              <ul style={{ listStyle: "none", padding: 0, margin: "0.6rem 0 0" }}>
                {skills.map((skillId) => (
                  <li
                    key={skillId}
                    className="small"
                    style={{ padding: "0.45rem 0", borderBottom: "1px solid var(--rule-soft)" }}
                  >
                    {pick(skillLabel(skillId), lang)}
                  </li>
                ))}
              </ul>
            </section>

            {stats.completed === stats.total ? (
              <section>
                <p className="eyebrow">{lang === "es" ? "Proyecto terminado" : "Project complete"}</p>
                <p className="small" style={{ marginTop: "0.5rem" }}>
                  {lang === "es"
                    ? "Añade una reflexión y publica el proyecto en tu portafolio si quieres compartirlo."
                    : "Add a reflection and publish the project to your portfolio if you want to share it."}
                </p>
                <Link className="btn btn-primary btn-sm" href="/portfolio" style={{ marginTop: "0.7rem" }}>
                  {t(lang, "nav.portfolio")}
                </Link>
              </section>
            ) : null}

            <section>
              <p className="eyebrow">{t(lang, "nav.tutor")}</p>
              <p className="small muted" style={{ marginTop: "0.45rem" }}>
                {lang === "es"
                  ? "El tutor conoce este proyecto y da pistas antes de respuestas."
                  : "The tutor knows this project and gives hints before answers."}
              </p>
              <Link className="mono tiny" href="/tutor" style={{ color: "var(--forest)" }}>
                {t(lang, "nav.tutor")} →
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
