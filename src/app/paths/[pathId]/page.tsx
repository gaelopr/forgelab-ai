import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, CheckCircle2, Clock, FolderKanban, WifiOff } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getEnrollments, getProfile, getProgress } from "@/lib/db";
import { latestDiagnostic } from "@/lib/learning-store";
import { getPath, isUnlocked, pathProgress, skillLabel, skillLevels } from "@/lib/curriculum";
import { AppShell } from "@/components/AppShell";
import { EnrollButton } from "@/components/EnrollButton";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { pick, t, type Lang } from "@/lib/i18n";

export default async function PathPage({ params }: { params: Promise<{ pathId: string }> }) {
  const { pathId } = await params;
  const path = getPath(pathId);
  if (!path) notFound();

  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const progress = await getProgress(user.id);
  const enrolled = (await getEnrollments(user.id)).includes(path.id);
  const stats = pathProgress(path, progress);
  const levels = skillLevels(progress);
  const stage = path.stages[0];
  const project = stage.project;
  const milestones = project.milestones;
  const offlineCount = milestones.filter((milestone) => milestone.offline).length;
  const diagnostic = await latestDiagnostic(user.id, path.id);
  const diagnosticStart = diagnostic?.recommended_milestone ?? null;
  const diagnosticMilestone = milestones.find((milestone) => milestone.id === diagnosticStart) ?? null;

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        <nav aria-label={t(lang, "nav.breadcrumb")} className="small muted">
          <Link href="/paths" style={{ color: "inherit" }}>
            {es ? "Explorar rutas" : "Explore paths"}
          </Link>{" "}
          / <span>{pick(path.title, lang)}</span>
        </nav>

        <header className="path-detail-head">
          <div className="stack" style={{ gap: "0.65rem" }}>
            <div className="row" style={{ gap: "0.4rem", flexWrap: "wrap" }}>
              <span className="badge badge-ok">{pick(path.level, lang)}</span>
              <span className="badge">{path.hours} {t(lang, "common.hours")}</span>
              <span className="badge">{milestones.length} {t(lang, "paths.milestones")}</span>
              {offlineCount === milestones.length ? (
                <span className="badge badge-warm">
                  <WifiOff size={13} aria-hidden="true" /> {es ? "Disponible sin conexión" : "Available offline"}
                </span>
              ) : null}
            </div>
            <h1 style={{ fontSize: "clamp(2.1rem, 4.6vw, 3.2rem)", maxWidth: "20ch" }}>
              {pick(path.title, lang)}
            </h1>
            <p className="lede" style={{ maxWidth: "58ch" }}>{pick(path.tagline, lang)}</p>
            <div className="row" style={{ gap: "0.6rem", flexWrap: "wrap", marginTop: "0.4rem" }}>
              {stats.next ? (
                <Link className="btn btn-primary" href={`/learn/${path.id}/${stats.next.id}`}>
                  {stats.completed === 0
                    ? es ? "Empezar el proyecto" : "Start the project"
                    : t(lang, "dashboard.continue")}
                </Link>
              ) : (
                <Link className="btn btn-primary" href="/portfolio">
                  {es ? "Ver mi portafolio" : "See my portfolio"}
                </Link>
              )}
              <Link className="btn btn-quiet" href={`/workspace/${project.id}`}>
                <FolderKanban size={16} aria-hidden="true" /> {t(lang, "project.workspace")}
              </Link>
              <EnrollButton pathId={path.id} enrolled={enrolled} lang={lang} context={pick(path.title, lang)} />
              <Link className="btn btn-quiet" href={`/diagnostic/${path.id}`}>
                {diagnostic ? (es ? "Repetir revisión inicial" : "Retake starting check") : es ? "Revisión inicial (opcional)" : "Starting check (optional)"}
              </Link>
            </div>
            {diagnostic ? (
              <p className="small muted" style={{ marginTop: "0.5rem" }}>
                {diagnosticMilestone
                  ? es
                    ? `Tu revisión sugiere empezar en «${pick(diagnosticMilestone.title, lang)}». Ese hito ya está abierto; no cuenta como dominio.`
                    : `Your check suggests starting with “${pick(diagnosticMilestone.title, lang)}”. That milestone is open; it does not count as mastery.`
                  : es
                    ? "Tu revisión sugiere empezar por el primer hito."
                    : "Your check suggests starting with the first milestone."}
              </p>
            ) : null}
          </div>
          <div className="path-progress-card">
            <p className="eyebrow">{es ? "Tu avance" : "Your progress"}</p>
            <p className="big-count">{stats.percent}%</p>
            <ProgressBar
              value={stats.percent}
              label={`${stats.completed} / ${stats.total} ${es ? "hitos" : "milestones"}`}
            />
            <p className="tiny muted">
              {stats.next
                ? `${es ? "Siguiente" : "Next"}: ${pick(stats.next.title, lang)}`
                : es ? "Ruta completada." : "Path completed."}
            </p>
          </div>
        </header>

        <div className="dash-layout">
          <div className="stack-lg">
            <section aria-labelledby="journey-heading">
              <div className="section-head">
                <div>
                  <p className="eyebrow">{t(lang, "roadmap.title")}</p>
                  <h2 id="journey-heading" style={{ marginTop: "0.35rem" }}>
                    {es ? "El camino del proyecto" : "The project journey"}
                  </h2>
                </div>
                <Link className="small" href={`/projects/${project.id}`} style={{ color: "var(--forest)", fontWeight: 600 }}>
                  {es ? "Resumen del proyecto" : "Project brief"}
                </Link>
              </div>

              <ol className="milestone-list">
                {milestones.map((milestone, index) => {
                  const row = progress.find((p) => p.milestone_id === milestone.id);
                  const done = row?.status === "completed";
                  const unlocked = isUnlocked(path, milestone.id, progress, diagnosticStart);
                  const current = !done && unlocked;
                  const previous = index > 0 ? milestones[index - 1] : null;
                  return (
                    <li className="milestone-card" key={milestone.id} data-state={done ? "done" : current ? "current" : "locked"}>
                      <div className="milestone-index" aria-hidden="true">
                        {done ? <CheckCircle2 size={20} /> : String(index + 1).padStart(2, "0")}
                      </div>
                      <div className="stack" style={{ gap: "0.45rem", minWidth: 0 }}>
                        <div className="row-between" style={{ alignItems: "flex-start", gap: "0.5rem" }}>
                          <h3 style={{ fontSize: "1.18rem" }}>{pick(milestone.title, lang)}</h3>
                          <span className={`badge ${done ? "badge-ok" : current ? "badge-warm" : ""}`}>
                            {done
                              ? t(lang, "common.completed")
                              : current
                                ? t(lang, "roadmap.youAreHere")
                                : t(lang, "common.locked")}
                          </span>
                        </div>
                        <p className="small muted" style={{ maxWidth: "58ch" }}>{pick(milestone.building, lang)}</p>
                        <div className="row" style={{ gap: "0.4rem", flexWrap: "wrap" }}>
                          <span className="badge">
                            <Clock size={13} aria-hidden="true" /> {milestone.minutes} {es ? "min" : "min"}
                          </span>
                          {milestone.skills.map((skillId) => (
                            <span className="badge" key={skillId}>{pick(skillLabel(skillId), lang)}</span>
                          ))}
                        </div>
                        {previous && !done && !current ? (
                          <p className="tiny muted">
                            {t(lang, "roadmap.prereq")}: {pick(previous.title, lang)}
                          </p>
                        ) : null}
                        <div className="row" style={{ gap: "0.5rem", marginTop: "0.2rem" }}>
                          {unlocked || done ? (
                            <Link className="btn btn-sm btn-quiet" href={`/learn/${path.id}/${milestone.id}`}>
                              {done ? es ? "Repasar" : "Review" : es ? "Abrir hito" : "Open milestone"}
                            </Link>
                          ) : (
                            <span className="tiny muted">
                              {es
                                ? "Completa el hito anterior para abrir este."
                                : "Complete the previous milestone to open this one."}
                            </span>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>

            <section aria-labelledby="skills-heading" className="ui-card stack">
              <div className="row" style={{ gap: "0.5rem" }}>
                <BookOpen size={18} aria-hidden="true" style={{ color: "var(--forest)" }} />
                <h2 id="skills-heading" style={{ fontSize: "1.35rem" }}>{t(lang, "project.skills")}</h2>
              </div>
              <ul className="skill-list">
                {path.skills.map((skill) => {
                  const level = levels.get(skill.id)?.level ?? 0;
                  return (
                    <li key={skill.id}>
                      <div className="row-between" style={{ gap: "0.5rem", alignItems: "baseline" }}>
                        <strong>{pick(skill.label, lang)}</strong>
                        <span className="ticks" role="img" aria-label={es ? `Nivel ${level} de 5` : `Level ${level} of 5`}>
                          {[1, 2, 3, 4, 5].map((tick) => (
                            <i key={tick} data-on={tick <= level ? "true" : "false"} />
                          ))}
                        </span>
                      </div>
                      <p className="small muted">{pick(skill.why, lang)}</p>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          <aside className="dash-aside">
            <section className="aside-card stack" style={{ gap: "0.55rem" }}>
              <p className="eyebrow">{t(lang, "share.project")}</p>
              <h2 style={{ fontSize: "1.25rem" }}>{pick(project.title, lang)}</h2>
              <p>{pick(project.problem, lang)}</p>
              <p>
                <strong style={{ color: "var(--ink)" }}>{t(lang, "project.deliverable")}:</strong>{" "}
                {pick(project.deliverable, lang)}
              </p>
              <Link className="small" href={`/projects/${project.id}`} style={{ color: "var(--forest)", fontWeight: 600 }}>
                {es ? "Leer el resumen" : "Read the brief"}
              </Link>
            </section>

            <section className="aside-card stack" style={{ gap: "0.5rem" }}>
              <div className="row" style={{ gap: "0.4rem" }}>
                <WifiOff size={16} aria-hidden="true" style={{ color: "var(--forest)" }} />
                <h2>{es ? "Aprender sin conexión" : "Learn offline"}</h2>
              </div>
              <p>
                {offlineCount} / {milestones.length}{" "}
                {es ? "hitos se pueden leer sin conexión." : "milestones can be read offline."}
              </p>
              <Link className="btn btn-sm btn-quiet" href="/offline">
                {es ? "Gestionar descargas" : "Manage downloads"}
              </Link>
            </section>

            <section className="aside-card stack" style={{ gap: "0.4rem" }}>
              <h2>{es ? "Idioma" : "Language"}</h2>
              <p className="small muted">
                {es
                  ? "Las lecciones incluyen texto en inglés y español. Usa el selector de idioma de la lección para cambiar el contenido."
                  : "Lessons include English and Spanish text. Use the lesson language switch to change the content."}
              </p>
            </section>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
