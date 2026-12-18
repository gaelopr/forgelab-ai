import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  FolderKanban,
  Sparkles,
  WifiOff,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getEnrollments, getProfile, getProgress, listPortfolio } from "@/lib/db";
import { paths, plannedPaths } from "@/content";
import { allMilestones, getPath, pathProgress, projectProgress } from "@/lib/curriculum";
import { AppShell } from "@/components/AppShell";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { WorldScene } from "@/components/illustrations/WorldArt";
import { getWorld, WORLDS } from "@/lib/worlds";
import { pick, type Lang } from "@/lib/i18n";

export function generateStaticParams() {
  return WORLDS.map((world) => ({ world: world.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ world: string }> }) {
  const { world: slug } = await params;
  const world = getWorld(slug);
  return { title: world ? world.name.en : "Learning world" };
}

export default async function WorldPage({ params }: { params: Promise<{ world: string }> }) {
  const { world: slug } = await params;
  const world = getWorld(slug);
  if (!world) notFound();

  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const progress = await getProgress(user.id);
  const enrolled = await getEnrollments(user.id);
  const portfolio = await listPortfolio(user.id);

  const worldPaths = world.pathIds
    .map((id) => getPath(id))
    .filter((path): path is NonNullable<typeof path> => Boolean(path));
  const worldMilestones = worldPaths.flatMap((path) => allMilestones(path));
  const doneMilestones = worldMilestones.filter((milestone) =>
    progress.some((row) => row.milestone_id === milestone.id && row.status === "completed"),
  ).length;
  const worldPercent = worldMilestones.length
    ? Math.round((doneMilestones / worldMilestones.length) * 100)
    : 0;
  const planned = plannedPaths.filter((item) => world.plannedDomains.includes(item.domain));

  // Studio world shows every real project so children can pick something to build.
  const studioProjects = paths.flatMap((path) =>
    path.stages.map((stage) => ({
      path,
      project: stage.project,
      stats: projectProgress(stage.project, progress),
    })),
  );

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg" data-world={world.slug}>
        <nav aria-label={es ? "Ruta de navegación" : "Breadcrumb"} className="small muted">
          <Link href="/dashboard" className="breadcrumb-link">
            {es ? "Inicio" : "Home"}
          </Link>{" "}
          / <span>{pick(world.name, lang)}</span>
        </nav>

        <header className="world-hero">
          <div className="world-hero-copy">
            <p className="eyebrow">{pick(world.kicker, lang)}</p>
            <h1>{pick(world.name, lang)}</h1>
            <p className="lede">{pick(world.tagline, lang)}</p>
            <div className="row" style={{ flexWrap: "wrap", marginTop: "0.3rem" }}>
              {worldPaths.length > 0 ? (
                <Link className="btn btn-primary" href="#world-paths">
                  {es ? "Ver rutas del mundo" : "See paths in this world"} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              ) : world.kind === "studio" ? (
                <Link className="btn btn-primary" href="/workspace">
                  <FolderKanban size={16} aria-hidden="true" /> {es ? "Abrir taller" : "Open workshop"}
                </Link>
              ) : (
                <Link className="btn btn-primary" href="/resources">
                  <BookOpen size={16} aria-hidden="true" /> {es ? "Explorar recursos gratis" : "Explore free resources"}
                </Link>
              )}
              <Link className="btn btn-quiet" href="/paths">
                <Compass size={16} aria-hidden="true" /> {es ? "Todas las rutas" : "All paths"}
              </Link>
            </div>
            {worldMilestones.length > 0 ? (
              <div className="world-hero-progress">
                <div className="row-between tiny">
                  <span>{es ? "Tu avance en este mundo" : "Your progress in this world"}</span>
                  <strong>{worldPercent}%</strong>
                </div>
                <ProgressBar
                  value={worldPercent}
                  label={`${doneMilestones} / ${worldMilestones.length} ${es ? "hitos" : "milestones"}`}
                />
              </div>
            ) : null}
          </div>
          <div className="world-hero-art" aria-hidden="true">
            <WorldScene world={world.slug} />
          </div>
        </header>

        {worldPaths.length > 0 ? (
          <section id="world-paths" aria-labelledby="world-paths-heading" className="stack">
            <div className="section-head">
              <div>
                <p className="eyebrow">{es ? "Caminos reales" : "Real paths"}</p>
                <h2 id="world-paths-heading">{es ? "Rutas de este mundo" : "Paths in this world"}</h2>
              </div>
              <span className="small muted">
                {worldPaths.length} {es ? (worldPaths.length === 1 ? "ruta" : "rutas") : worldPaths.length === 1 ? "path" : "paths"}
              </span>
            </div>
            <div className="world-path-grid">
              {worldPaths.map((path) => {
                const stats = pathProgress(path, progress);
                const milestones = allMilestones(path);
                const isEnrolled = enrolled.includes(path.id);
                const offlineReady = milestones.length > 0 && milestones.every((milestone) => milestone.offline);
                const project = path.stages[0].project;
                return (
                  <article className="world-path-card" key={path.id}>
                    <div className="row" style={{ gap: "0.4rem", flexWrap: "wrap" }}>
                      <span className="badge badge-blue">{pick(path.level, lang)}</span>
                      <span className="badge">
                        <Clock size={12} aria-hidden="true" /> {path.hours} h
                      </span>
                      {offlineReady ? (
                        <span className="badge badge-warm">
                          <WifiOff size={12} aria-hidden="true" /> {es ? "Sin conexión" : "Offline"}
                        </span>
                      ) : null}
                      {stats.finished ? (
                        <span className="badge badge-ok">
                          <CheckCircle2 size={12} aria-hidden="true" /> {es ? "Completada" : "Complete"}
                        </span>
                      ) : isEnrolled ? (
                        <span className="badge badge-ok">{es ? "En curso" : "Enrolled"}</span>
                      ) : null}
                    </div>
                    <h3>{pick(path.title, lang)}</h3>
                    <p className="small muted">{pick(path.tagline, lang)}</p>
                    <p className="tiny muted">
                      {es ? "Proyecto: " : "Project: "} {pick(project.title, lang)} · {milestones.length}{" "}
                      {es ? "hitos" : "milestones"}
                    </p>
                    {isEnrolled ? (
                      <div>
                        <div className="row-between tiny muted">
                          <span>{stats.completed}/{stats.total}</span>
                          <span>{stats.percent}%</span>
                        </div>
                        <ProgressBar
                          value={stats.percent}
                          label={`${stats.completed} / ${stats.total}`}
                        />
                      </div>
                    ) : null}
                    <div className="row" style={{ flexWrap: "wrap", marginTop: "auto" }}>
                      {isEnrolled && stats.next ? (
                        <Link className="btn btn-sm btn-primary" href={`/learn/${path.id}/${stats.next.id}`}>
                          {es ? "Continuar" : "Continue"} <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      ) : (
                        <Link className="btn btn-sm btn-primary" href={`/paths/${path.id}`}>
                          {stats.completed > 0 ? (es ? "Seguir" : "Keep going") : es ? "Empezar" : "Start"}
                          <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      )}
                      <Link className="btn btn-sm btn-quiet" href={`/paths/${path.id}`}>
                        {es ? "Ver detalles" : "View details"}
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ) : null}

        {world.kind === "studio" ? (
          <>
            <section aria-labelledby="studio-projects-heading" className="stack">
              <div className="section-head">
                <div>
                  <p className="eyebrow">{es ? "Manos a la obra" : "Hands on"}</p>
                  <h2 id="studio-projects-heading">{es ? "Proyectos para construir" : "Projects to build"}</h2>
                </div>
                <Link className="small link-arrow" href="/workspace">
                  {es ? "Abrir taller" : "Open workshop"} <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
              <div className="studio-grid">
                {studioProjects.map(({ path, project, stats }) => (
                  <article className="studio-card" key={project.id}>
                    <p className="eyebrow">{pick(path.title, lang)}</p>
                    <h3>{pick(project.title, lang)}</h3>
                    <p className="small muted">{pick(project.problem, lang)}</p>
                    <p className="tiny muted">
                      <strong>{es ? "Entrega: " : "Deliverable: "}</strong>
                      {pick(project.deliverable, lang)}
                    </p>
                    {stats.completed > 0 ? (
                      <ProgressBar
                        value={stats.percent}
                        label={`${stats.completed} / ${stats.total}`}
                      />
                    ) : null}
                    <div className="row" style={{ flexWrap: "wrap", marginTop: "auto" }}>
                      <Link className="btn btn-sm btn-primary" href={`/workspace/${project.id}`}>
                        {es ? "Abrir espacio" : "Open workspace"} <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                      <Link className="btn btn-sm btn-quiet" href={`/projects/${project.id}`}>
                        {es ? "Ver breve" : "View brief"}
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section aria-labelledby="studio-gallery-heading" className="stack">
              <div className="section-head">
                <div>
                  <p className="eyebrow">{es ? "Tu galería" : "Your gallery"}</p>
                  <h2 id="studio-gallery-heading">{es ? "Trabajos terminados" : "Finished work"}</h2>
                </div>
                <Link className="small link-arrow" href="/portfolio">
                  {es ? "Ver portafolio" : "See portfolio"} <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
              {portfolio.length ? (
                <div className="showcase-grid">
                  {portfolio.slice(0, 4).map((entry) => (
                    <article className="showcase-card" key={entry.id}>
                      <div className="showcase-art" aria-hidden="true">
                        <Sparkles size={26} />
                      </div>
                      <div className="stack" style={{ gap: "0.3rem" }}>
                        <h3>{entry.title}</h3>
                        <p className="small muted">{entry.summary || entry.reflection || ""}</p>
                        <Link className="small link-arrow" href={`/p/${entry.id}`}>
                          {es ? "Abrir" : "Open"} <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="plate">
                  <div className="plate-body stack">
                    <h3>{es ? "Tu galería está esperando su primera obra." : "Your gallery is waiting for its first piece."}</h3>
                    <p className="small muted">
                      {es
                        ? "Completa un proyecto y publícalo desde tu portafolio."
                        : "Finish a project and publish it from your portfolio."}
                    </p>
                  </div>
                </div>
              )}
            </section>
          </>
        ) : null}

        {world.kind === "coming-soon" ? (
          <section aria-labelledby="coming-heading" className="coming-panel stack">
            <div className="row" style={{ gap: "0.5rem", alignItems: "center" }}>
              <span className="badge badge-warm">{es ? "En desarrollo" : "In development"}</span>
              <h2 id="coming-heading" style={{ fontSize: "1.4rem" }}>
                {es ? "Este mundo está creciendo." : "This world is still growing."}
              </h2>
            </div>
            <p className="small muted" style={{ maxWidth: "62ch" }}>
              {es
                ? "Publicamos una ruta solo cuando cada hito está completo. Mientras tanto, puedes usar los recursos gratuitos o explorar otros mundos."
                : "We publish a path only when every milestone is complete. In the meantime, you can use the free resources or explore other worlds."}
            </p>
            {planned.length ? (
              <div className="planned-list">
                {planned.map((item) => (
                  <div className="planned-card" key={item.domain}>
                    <strong>{pick(item.title, lang)}</strong>
                    <span className="small muted">{pick(item.tagline, lang)}</span>
                  </div>
                ))}
              </div>
            ) : null}
            <div className="row" style={{ flexWrap: "wrap" }}>
              <Link className="btn btn-primary" href="/resources">
                <BookOpen size={16} aria-hidden="true" /> {es ? "Recursos gratuitos" : "Free resources"}
              </Link>
              <Link className="btn btn-quiet" href="/paths">
                {es ? "Ver rutas abiertas" : "See open paths"}
              </Link>
            </div>
          </section>
        ) : null}

        {planned.length > 0 && world.kind !== "coming-soon" ? (
          <section aria-labelledby="also-growing-heading" className="coming-panel">
            <p className="eyebrow">{es ? "Creciendo aquí" : "Growing here"}</p>
            <h2 id="also-growing-heading" style={{ fontSize: "1.25rem", marginTop: "0.3rem" }}>
              {es ? "Lo próximo en este mundo" : "What comes next in this world"}
            </h2>
            <div className="planned-list" style={{ marginTop: "0.8rem" }}>
              {planned.map((item) => (
                <div className="planned-card" key={item.domain}>
                  <strong>{pick(item.title, lang)}</strong>
                  <span className="small muted">{pick(item.tagline, lang)}</span>
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}
