import Link from "next/link";
import { FolderKanban, ArrowRight } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getEnrollments, getProfile, getProgress } from "@/lib/db";
import { paths } from "@/content";
import { projectProgress } from "@/lib/curriculum";
import { AppShell } from "@/components/AppShell";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { JourneyHero } from "@/components/ui/JourneyHero";
import { pick, type Lang } from "@/lib/i18n";

export const metadata = { title: "Project workspace" };

export default async function WorkspaceIndexPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const progress = await getProgress(user.id);
  const enrolled = await getEnrollments(user.id);

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <JourneyHero
        art="projects"
        tone="sky"
        eyebrow={es ? "Construir" : "Build"}
        title={es ? "Tu taller de proyectos." : "Your project workshop."}
        description={
          es
            ? "Practica, escribe y guarda el trabajo de tus proyectos. Puedes usar estos espacios para borradores y pruebas."
            : "Practise, write and save your project work. You can use these spaces for drafts and experiments."
        }
      >
        <Link className="btn btn-primary" href="/projects">
          {es ? "Ver todos los proyectos" : "See all projects"} <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <Link className="btn btn-quiet" href="/portfolio">
          {es ? "Mi portafolio" : "My portfolio"}
        </Link>
      </JourneyHero>

      <div className="path-cards">
        {paths.flatMap((path) =>
          path.stages.map((stage) => {
            const stats = projectProgress(stage.project, progress);
            return (
              <article className="ui-card stack" key={stage.project.id} style={{ gap: "0.75rem" }}>
                <div className="row-between" style={{ alignItems: "flex-start" }}>
                  <div className="row" style={{ gap: "0.5rem", alignItems: "center" }}>
                    <FolderKanban size={18} aria-hidden="true" style={{ color: "var(--forest)" }} />
                    <p className="eyebrow">{pick(path.title, lang)}</p>
                  </div>
                  {enrolled.includes(path.id) ? (
                    <span className="badge badge-ok">{es ? "En curso" : "Enrolled"}</span>
                  ) : (
                    <span className="badge">{es ? "Abierto" : "Open"}</span>
                  )}
                </div>
                <h2 style={{ fontSize: "1.25rem" }}>{pick(stage.project.title, lang)}</h2>
                <p className="small muted">{pick(stage.project.deliverable, lang)}</p>
                {stats.total > 0 ? (
                  <ProgressBar
                    value={stats.completed === stats.total ? 100 : Math.round((stats.completed / stats.total) * 100)}
                    label={`${stats.completed} / ${stats.total} ${es ? "hitos" : "milestones"}`}
                  />
                ) : null}
                <div className="row" style={{ flexWrap: "wrap" }}>
                  <Link className="btn btn-primary" href={`/workspace/${stage.project.id}`}>
                    {es ? "Abrir espacio" : "Open workspace"} <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link className="btn btn-quiet" href={`/projects/${stage.project.id}`}>
                    {es ? "Ver proyecto" : "View project"}
                  </Link>
                </div>
              </article>
            );
          }),
        )}
      </div>
      <p className="tiny muted" style={{ marginTop: "1.5rem" }}>
        {es
          ? "Los espacios de proyecto son para practicar. Las actividades que cuentan para tu progreso están en cada lección."
          : "Project workspaces are for practice. The activities that count toward progress are inside each lesson."}
      </p>
    </AppShell>
  );
}
