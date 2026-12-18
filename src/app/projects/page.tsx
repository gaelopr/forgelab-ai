import Link from "next/link";
import { ArrowRight, ClipboardList } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getEnrollments, getProfile, getProgress } from "@/lib/db";
import { paths } from "@/content";
import { briefForProject } from "@/content/projects";
import { projectProgress } from "@/lib/curriculum";
import { getLatestSubmission } from "@/lib/learning-store";
import { AppShell } from "@/components/AppShell";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { JourneyHero } from "@/components/ui/JourneyHero";
import { pick, type Lang } from "@/lib/i18n";

export const metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const progress = await getProgress(user.id);
  const enrolled = await getEnrollments(user.id);

  const rows = await Promise.all(
    paths.flatMap((path) =>
      path.stages.map(async (stage) => {
      const stats = projectProgress(stage.project, progress);
      const brief = briefForProject(stage.project.id);
      const submission = await getLatestSubmission(user.id, stage.project.id);
      const started = stage.project.milestones.some((milestone) =>
        progress.some((row) => row.milestone_id === milestone.id),
      );
        return { path, project: stage.project, stats, brief, submission, started };
      }),
    ),
  );
  const startedRows = rows.filter((row) => row.started || row.submission);

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        <JourneyHero
          art="projects"
          tone="sky"
          eyebrow={es ? "Aprender haciendo" : "Learning by building"}
          title={es ? "Crea proyectos que puedes mostrar." : "Build projects you can show."}
          description={
            es
              ? "Cada ruta termina en un proyecto real. Puedes abrir el espacio de trabajo cuando quieras; la entrega y la rúbrica se abren al completar los hitos."
              : "Each path ends in a real project. You can open the workspace at any time; submission and the rubric open when you finish the milestones."
          }
        >
          <Link className="btn btn-primary" href="/workspace">
            {es ? "Ir a mi espacio de trabajo" : "Go to my workspace"} <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link className="btn btn-quiet" href="/paths">
            {es ? "Explorar rutas" : "Explore paths"}
          </Link>
        </JourneyHero>

        {startedRows.length === 0 ? (
          <section className="banner stack" style={{ gap: "0.4rem" }}>
            <p style={{ fontWeight: 600 }}>{es ? "Todavía no has empezado a construir." : "You haven't started building yet."}</p>
            <p className="small muted">
              {es
                ? "Elige una ruta y empieza por su primer hito. Cuando avances, tus proyectos activos aparecerán primero aquí."
                : "Choose a path and start its first milestone. As you progress, your active projects will appear first here."}
            </p>
            <div>
              <Link className="btn btn-sm btn-primary" href="/paths">
                {es ? "Explorar rutas" : "Explore paths"} <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </section>
        ) : (
          <section className="stack">
            <h2 style={{ fontSize: "1.35rem" }}>{es ? "Tus proyectos activos" : "Your active projects"}</h2>
            <div className="path-cards">
              {startedRows.map((row) => (
                <article className="ui-card stack" key={row.project.id} style={{ gap: "0.65rem" }}>
                  <div className="row-between" style={{ alignItems: "flex-start", gap: "0.75rem" }}>
                    <div className="row" style={{ gap: "0.45rem", alignItems: "center" }}>
                      <ClipboardList size={17} aria-hidden="true" style={{ color: "var(--forest)" }} />
                      <p className="eyebrow">{pick(row.path.title, lang)}</p>
                    </div>
                    {row.submission ? (
                      <span className="badge badge-ok">{es ? "Entregado" : "Submitted"} · {row.submission.total_score}%</span>
                    ) : row.stats.completed === row.stats.total ? (
                      <span className="badge badge-warm">{es ? "Listo para entregar" : "Ready to submit"}</span>
                    ) : (
                      <span className="badge">{es ? "En curso" : "In progress"}</span>
                    )}
                  </div>
                  <h3 style={{ fontSize: "1.2rem" }}>{pick(row.project.title, lang)}</h3>
                  <p className="small muted">{pick(row.project.deliverable, lang)}</p>
                  <ProgressBar
                    value={row.stats.percent}
                    label={`${row.stats.completed} / ${row.stats.total} ${es ? "hitos" : "milestones"}`}
                  />
                  <div className="row" style={{ flexWrap: "wrap" }}>
                    <Link className="btn btn-primary btn-sm" href={`/workspace/${row.project.id}`}>
                      {es ? "Abrir espacio" : "Open workspace"} <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                    <Link className="btn btn-quiet btn-sm" href={`/projects/${row.project.id}`}>
                      {es ? "Ver breve" : "View brief"}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="stack">
          <div className="section-head">
            <h2 style={{ fontSize: "1.35rem" }}>{es ? "Catálogo de proyectos" : "Project catalogue"}</h2>
            <span className="small muted">
              {rows.length} {es ? "proyectos en rutas publicadas" : "projects in published paths"}
            </span>
          </div>
          <div className="path-cards">
            {rows.map((row) => (
              <article className="ui-card stack" key={row.project.id} style={{ gap: "0.6rem" }}>
                <div className="row" style={{ gap: "0.4rem", flexWrap: "wrap" }}>
                  <span className="badge">{pick(row.path.title, lang)}</span>
                  {enrolled.includes(row.path.id) ? (
                    <span className="badge badge-ok">{es ? "En curso" : "Enrolled"}</span>
                  ) : null}
                </div>
                <h3 style={{ fontSize: "1.15rem" }}>{pick(row.project.title, lang)}</h3>
                <p className="small muted">{pick(row.project.problem, lang)}</p>
                <div className="row" style={{ gap: "0.4rem", flexWrap: "wrap" }}>
                  {row.brief ? <span className="badge">{row.brief.difficulty[lang]}</span> : null}
                  {row.brief ? (
                    <span className="badge">
                      ≈ {row.brief.estimatedMinutes} {es ? "min" : "min"}
                    </span>
                  ) : null}
                </div>
                <div className="row" style={{ flexWrap: "wrap", marginTop: "0.25rem" }}>
                  <Link className="btn btn-sm" href={`/projects/${row.project.id}`}>
                    {es ? "Ver proyecto" : "View project"}
                  </Link>
                  <Link className="btn btn-sm btn-quiet" href={`/workspace/${row.project.id}`}>
                    {es ? "Abrir espacio" : "Open workspace"}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
