import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  FolderKanban,
  MessageCircle,
  RefreshCw,
  Sparkles,
  Trophy,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import {
  getEnrollments,
  getProfile,
  getProgress,
  listPortfolio,
} from "@/lib/db";
import { paths, plannedPaths } from "@/content";
import {
  allMilestones,
  getPath,
  pathProgress,
  recommendPath,
  skillLabel,
  skillLevels,
} from "@/lib/curriculum";
import { nextBestAction } from "@/lib/adaptive";
import { ensureMemoryItems, dueMemoryItems } from "@/lib/learning-store";
import { AppShell } from "@/components/AppShell";
import { ContinueLearningCard } from "@/components/learning/ContinueLearningCard";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Mascot, WorldScene } from "@/components/illustrations/WorldArt";
import { WORLDS } from "@/lib/worlds";
import { pick, type Lang } from "@/lib/i18n";
import type { Milestone, Project } from "@/content/types";

export const metadata = { title: "Home" };

function greeting(es: boolean, hour: number) {
  if (es) {
    if (hour < 12) return "Buenos días";
    if (hour < 19) return "Buenas tardes";
    return "Buenas noches";
  }
  if (hour < 12) return "Good morning";
  if (hour < 19) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const progress = await getProgress(user.id);
  const enrolledIds = await getEnrollments(user.id);
  const portfolio = await listPortfolio(user.id);

  const enrolled = enrolledIds
    .map((id) => getPath(id))
    .filter((path): path is NonNullable<typeof path> => Boolean(path));

  const completedMilestoneIds = new Set(
    progress.filter((row) => row.status === "completed").map((row) => row.milestone_id),
  );
  const completedCount = completedMilestoneIds.size;

  // The path with the most recent activity is the one to continue.
  const lastTouched = new Map<string, number>();
  for (const row of progress) {
    lastTouched.set(row.path_id, Math.max(lastTouched.get(row.path_id) ?? 0, row.updated_at));
  }
  const sortedEnrolled = [...enrolled].sort(
    (a, b) => (lastTouched.get(b.id) ?? 0) - (lastTouched.get(a.id) ?? 0),
  );
  const currentPath = sortedEnrolled.find((path) => pathProgress(path, progress).next) ?? null;
  const currentStats = currentPath ? pathProgress(currentPath, progress) : null;
  const currentStage = currentPath?.stages[0];
  const currentMilestones: Milestone[] = currentPath ? allMilestones(currentPath) : [];
  const currentDoneIds = currentMilestones
    .filter((milestone) => completedMilestoneIds.has(milestone.id))
    .map((milestone) => milestone.id);
  const currentNext = currentStats?.next ?? null;

  // A real recommendation based on the learner's goal, never invented.
  const recommendedId = recommendPath({ goal: profile.goal, experience: profile.experience });
  const recommendedPath =
    paths.find((path) => path.id === recommendedId && !enrolledIds.includes(path.id)) ??
    paths.find((path) => !enrolledIds.includes(path.id)) ??
    paths.find((path) => path.id === recommendedId) ??
    paths[0];

  // Daily spark: one real theory idea from the published content, chosen by date.
  const ideas = paths.flatMap((path) =>
    allMilestones(path).flatMap((milestone) =>
      milestone.theory.map((theory) => ({
        path,
        milestone,
        heading: pick(theory.heading, lang),
        body: pick(theory.body, lang),
        example: theory.example,
      })),
    ),
  );
  const now = new Date();
  const dayIndex = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
  const spark = ideas.length ? ideas[dayIndex % ideas.length] : null;

  // Reviews that are really due.
  await ensureMemoryItems(user.id, progress);
  const dueReviews = (await dueMemoryItems(user.id)).length;

  // Next concrete step from real evidence (reviews, thin practice, next lesson, project).
  const nextAction = await nextBestAction(user.id);
  const NextStepIcon =
    nextAction.kind === "review"
      ? RefreshCw
      : nextAction.kind === "project"
        ? FolderKanban
        : nextAction.kind === "explore" || nextAction.kind === "diagnostic"
          ? Compass
          : BookOpen;

  // Real skill level derived from recorded evidence (0–5).
  const skillRows = [...skillLevels(progress).entries()].slice(0, 5).map(([id, entry]) => ({
    id,
    label: pick(skillLabel(id), lang),
    level: entry.level,
  }));

  // Active projects built from real progress.
  const allProjects: { pathId: string; pathTitle: string; project: Project; done: number; total: number }[] =
    paths.flatMap((path) =>
      path.stages.map((stage) => {
        const total = stage.project.milestones.length;
        const done = stage.project.milestones.filter((milestone) =>
          completedMilestoneIds.has(milestone.id),
        ).length;
        return { pathId: path.id, pathTitle: pick(path.title, lang), project: stage.project, done, total };
      }),
    );
  const activeProjects = allProjects
    .filter((item) => item.done > 0 && item.done < item.total)
    .sort((a, b) => b.done / b.total - a.done / a.total)
    .slice(0, 3);

  const hour = now.getHours();
  const firstName = user.name ? user.name.split(" ")[0] : es ? "Explorador" : "Explorer";
  const projectCount = paths.reduce((sum, path) => sum + path.stages.length, 0);
  const worldStats = WORLDS.map((world) => {
    const worldPaths = world.pathIds.map(getPath).filter(Boolean);
    const worldMilestones = worldPaths.flatMap((path) => (path ? allMilestones(path) : []));
    const done = worldMilestones.filter((milestone) => completedMilestoneIds.has(milestone.id)).length;
    const total = worldMilestones.length;
    return {
      world,
      pathCount: worldPaths.length,
      done,
      total,
      percent: total ? Math.round((done / total) * 100) : 0,
      planned: plannedPaths.filter((item) => world.plannedDomains.includes(item.domain)),
    };
  });

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        {!profile.onboarded ? (
          <div className="banner row-between" style={{ flexWrap: "wrap", gap: "0.75rem" }}>
            <span>
              {es
                ? "Cuéntanos qué quieres aprender para preparar tu plan."
                : "Tell us what you want to learn so we can shape your plan."}
            </span>
            <Link className="btn btn-sm btn-primary" href="/onboarding">
              {es ? "Empezar" : "Start"} <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        ) : null}

        {/* Welcome environment */}
        <section className="dash-hero" aria-labelledby="welcome-heading">
          <div className="dash-hero-copy">
            <p className="eyebrow">
              {greeting(es, hour)}, {firstName}
            </p>
            <h1 id="welcome-heading">
              {currentPath
                ? es
                  ? "Tu próxima aventura te espera."
                  : "Your next adventure is waiting."
                : es
                  ? "Elige un mundo. Empieza una aventura."
                  : "Pick a world. Start an adventure."}
            </h1>
            <p className="lede">
              {currentPath
                ? es
                  ? `Sigues en «${pick(currentPath.title, lang)}». Un hito pequeño hoy mantiene el ritmo.`
                  : `You are in “${pick(currentPath.title, lang)}”. One small milestone today keeps the rhythm.`
                : es
                  ? "Aprende resolviendo problemas reales. Elige un mundo y construye algo que funcione."
                  : "Learn by solving real problems. Choose a world and build something that works."}
            </p>
            <div className="dash-hero-actions">
              {currentPath && currentNext ? (
                <Link className="btn btn-primary" href={`/learn/${currentPath.id}/${currentNext.id}`}>
                  {es ? "Seguir aprendiendo" : "Continue learning"} <ArrowRight size={17} aria-hidden="true" />
                </Link>
              ) : (
                <Link className="btn btn-primary" href={recommendedPath ? `/paths/${recommendedPath.id}` : "/paths"}>
                  {es ? "Empezar una ruta" : "Start a path"} <ArrowRight size={17} aria-hidden="true" />
                </Link>
              )}
              <Link className="btn btn-quiet" href="/paths">
                <Compass size={16} aria-hidden="true" /> {es ? "Explorar rutas" : "Explore paths"}
              </Link>
            </div>
            <dl className="dash-stats">
              <div>
                <dt>{es ? "Rutas activas" : "Active paths"}</dt>
                <dd>{enrolled.length}</dd>
              </div>
              <div>
                <dt>{es ? "Hitos logrados" : "Milestones reached"}</dt>
                <dd>{completedCount}</dd>
              </div>
              <div>
                <dt>{es ? "Proyectos" : "Projects"}</dt>
                <dd>{projectCount}</dd>
              </div>
            </dl>
          </div>
          <div className="dash-hero-art" aria-hidden="true">
            <span className="hero-sun" />
            <Mascot className="dash-mascot" mood={completedCount > 0 ? "wink" : "happy"} />
            <span className="hero-chip chip-a">
              <Sparkles size={14} /> {es ? "Curiosidad" : "Curiosity"}
            </span>
            <span className="hero-chip chip-b">
              <CheckCircle2 size={14} /> {es ? "A tu ritmo" : "Your pace"}
            </span>
            <span className="hero-chip chip-c">
              <BookOpen size={14} /> {es ? "Sin conexión" : "Offline ready"}
            </span>
          </div>
        </section>

        <div className="dash-layout">
          <div className="stack-lg" style={{ minWidth: 0 }}>
            {/* Concrete next step from real evidence */}
            <section aria-labelledby="next-step-heading" className="next-step-card">
              <div className="next-step-head">
                <span className="badge badge-warm">
                  <NextStepIcon size={13} aria-hidden="true" /> {es ? "Tu siguiente paso" : "Your next step"}
                </span>
                <span className="tiny muted">
                  ≈ {nextAction.minutes} {es ? "min" : "min"}
                </span>
              </div>
              <h2 id="next-step-heading">{pick(nextAction.title, lang)}</h2>
              <p className="small muted">{pick(nextAction.reason, lang)}</p>
              <div className="row">
                <Link className="btn btn-sm btn-primary" href={nextAction.href}>
                  {pick(nextAction.cta, lang)} <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </section>

            {/* Continue learning / start */}
            {currentPath && currentStats && currentNext && currentStage ? (
              <section aria-labelledby="continue-heading">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">{es ? "Tu aventura" : "Your adventure"}</p>
                    <h2 id="continue-heading">{es ? "Continúa donde lo dejaste" : "Pick up where you left off"}</h2>
                  </div>
                </div>
                <ContinueLearningCard
                  pathId={currentPath.id}
                  pathTitle={pick(currentPath.title, lang)}
                  projectId={currentStage.project.id}
                  projectTitle={pick(currentStage.project.title, lang)}
                  milestoneId={currentNext.id}
                  milestoneTitle={pick(currentNext.title, lang)}
                  milestoneDescription={pick(currentNext.building, lang)}
                  minutes={currentNext.minutes}
                  percent={currentStats.percent}
                  completed={currentStats.completed}
                  total={currentStats.total}
                  milestones={currentMilestones}
                  doneIds={currentDoneIds}
                  lang={lang}
                />
              </section>
            ) : (
              <section aria-labelledby="start-heading">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">{es ? "Primer paso" : "First step"}</p>
                    <h2 id="start-heading">{es ? "Tu primera aventura" : "Your first adventure"}</h2>
                  </div>
                </div>
                {recommendedPath ? (
                  <article className="start-card">
                    <div className="start-card-art" aria-hidden="true">
                      <WorldScene world="mathematics" />
                    </div>
                    <div className="stack" style={{ gap: "0.55rem" }}>
                      <div className="row" style={{ gap: "0.35rem", flexWrap: "wrap" }}>
                        <span className="badge badge-blue">{pick(recommendedPath.level, lang)}</span>
                        <span className="badge">
                          <Clock size={13} aria-hidden="true" /> {recommendedPath.hours} h
                        </span>
                      </div>
                      <h3 style={{ fontSize: "1.35rem" }}>{pick(recommendedPath.title, lang)}</h3>
                      <p className="small muted">{pick(recommendedPath.tagline, lang)}</p>
                      <p className="small">
                        {es ? "Proyecto: " : "Project: "}
                        <strong>{pick(recommendedPath.stages[0].project.title, lang)}</strong>
                      </p>
                      <div className="row" style={{ flexWrap: "wrap" }}>
                        <Link className="btn btn-primary" href={`/paths/${recommendedPath.id}`}>
                          {es ? "Ver esta ruta" : "See this path"} <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                        <Link className="btn btn-quiet" href="/paths">
                          {es ? "Ver todas" : "See all"}
                        </Link>
                      </div>
                    </div>
                  </article>
                ) : null}
              </section>
            )}

            {/* Explore learning worlds */}
            <section aria-labelledby="worlds-heading">
              <div className="section-head">
                <div>
                  <p className="eyebrow">{es ? "Elige tu mundo" : "Choose your world"}</p>
                  <h2 id="worlds-heading">{es ? "Mundos por explorar" : "Worlds to explore"}</h2>
                </div>
                <span className="small muted">
                  {es ? "Cada mundo tiene su propio camino" : "Each world has its own path"}
                </span>
              </div>
              <div className="worlds-grid">
                {worldStats.map(({ world, pathCount, done, total, percent, planned }) => {
                  const coming = world.kind === "coming-soon";
                  return (
                    <Link
                      key={world.slug}
                      href={`/worlds/${world.slug}`}
                      className={`world-card world-${world.slug}`}
                      data-world={world.slug}
                    >
                      <div className="world-card-art">
                        <WorldScene world={world.slug} />
                      </div>
                      <div className="world-card-body">
                        <p className="world-kicker">{pick(world.kicker, lang)}</p>
                        <h3>{pick(world.name, lang)}</h3>
                        <p className="world-desc">{pick(world.tagline, lang)}</p>
                        <div className="world-card-foot">
                          {coming ? (
                            <span className="badge badge-warm">{es ? "En desarrollo" : "In development"}</span>
                          ) : world.kind === "studio" ? (
                            <span className="badge badge-ok">
                              {projectCount} {es ? "proyectos" : "projects"}
                            </span>
                          ) : (
                            <>
                              <span className="badge badge-ok">
                                {pathCount} {es ? "rutas" : "paths"}
                              </span>
                              {total > 0 ? (
                                <span className="world-progress" aria-label={`${percent}%`}>
                                  {done}/{total} · {percent}%
                                </span>
                              ) : null}
                            </>
                          )}
                          <span className="world-go" aria-hidden="true">
                            <ArrowRight size={16} />
                          </span>
                        </div>
                        {total > 0 && !coming ? (
                          <ProgressBar value={percent} label={`${done} / ${total}`} />
                        ) : null}
                        {coming && planned.length ? (
                          <p className="tiny muted">
                            {pick(planned[0].title, lang)}
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* Creative showcase */}
            <section aria-labelledby="showcase-heading">
              <div className="section-head">
                <div>
                  <p className="eyebrow">{es ? "Lo que has creado" : "What you have made"}</p>
                  <h2 id="showcase-heading">{es ? "Tu vitrina creativa" : "Your creative showcase"}</h2>
                </div>
                <Link className="small link-arrow" href="/portfolio">
                  {es ? "Ver portafolio" : "See portfolio"} <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>

              {portfolio.length > 0 ? (
                <div className="showcase-grid">
                  {portfolio.slice(0, 3).map((entry) => (
                    <article className="showcase-card" key={entry.id}>
                      <div className="showcase-art" aria-hidden="true">
                        <Trophy size={26} />
                      </div>
                      <div className="stack" style={{ gap: "0.35rem" }}>
                        <h3>{entry.title}</h3>
                        <p className="small muted">{entry.summary || entry.reflection || ""}</p>
                        <Link className="small link-arrow" href={`/p/${entry.id}`}>
                          {es ? "Abrir proyecto" : "Open project"} <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="showcase-empty">
                  <div className="showcase-empty-art" aria-hidden="true">
                    <Mascot className="mascot-small" />
                  </div>
                  <div className="stack" style={{ gap: "0.4rem" }}>
                    <h3>{es ? "Tu primera creación empieza con un proyecto." : "Your first creation starts with a project."}</h3>
                    <p className="small muted">
                      {es
                        ? "Abre un espacio de trabajo, guarda tus ideas y añade tu trabajo terminado al portafolio."
                        : "Open a workspace, save your ideas and add your finished work to the portfolio."}
                    </p>
                    <div className="row" style={{ flexWrap: "wrap" }}>
                      <Link className="btn btn-sm btn-primary" href="/workspace">
                        <FolderKanban size={15} aria-hidden="true" /> {es ? "Abrir espacio de trabajo" : "Open workspace"}
                      </Link>
                      <Link className="btn btn-sm btn-quiet" href="/projects">
                        {es ? "Ver proyectos" : "See projects"}
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              {activeProjects.length > 0 ? (
                <div className="active-projects">
                  <p className="eyebrow">{es ? "Proyectos en curso" : "Projects in progress"}</p>
                  <ul className="active-project-list">
                    {activeProjects.map((item) => (
                      <li key={item.project.id}>
                        <Link href={`/workspace/${item.project.id}`} className="active-project">
                          <span>
                            <strong>{pick(item.project.title, lang)}</strong>
                            <span className="tiny muted"> · {item.pathTitle}</span>
                          </span>
                          <span className="badge">
                            {item.done}/{item.total}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          </div>

          {/* Companion sidebar */}
          <aside className="dash-aside">
            <section className="aside-card spark-card" aria-labelledby="spark-heading">
              <div className="row" style={{ gap: "0.4rem" }}>
                <Sparkles size={16} aria-hidden="true" style={{ color: "var(--clay-ink)" }} />
                <p className="eyebrow" id="spark-heading">
                  {es ? "Descubrimiento del día" : "Daily discovery"}
                </p>
              </div>
              {spark ? (
                <>
                  <h2 style={{ fontSize: "1.2rem" }}>{spark.heading}</h2>
                  <p className="small">{spark.body}</p>
                  {spark.example ? <p className="spark-example">{spark.example}</p> : null}
                  <Link className="btn btn-sm btn-quiet" href={`/paths/${spark.path.id}`}>
                    {es ? "Explorar esta idea" : "Explore this idea"} <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </>
              ) : null}
            </section>

            <section className="aside-card companion-card">
              <div className="companion-art" aria-hidden="true">
                <Mascot className="mascot-mini" />
              </div>
              <h2>{es ? "¿Tienes una pregunta?" : "Have a question?"}</h2>
              <p className="small muted">
                {es
                  ? "Tu acompañante te da pistas y preguntas. No te da la respuesta de inmediato."
                  : "Your companion gives hints and questions. It does not hand you the answer at once."}
              </p>
              <Link className="btn btn-sm btn-primary" href="/tutor">
                <MessageCircle size={15} aria-hidden="true" /> {es ? "Hablar con el acompañante" : "Talk to the companion"}
              </Link>
            </section>

            <section className="aside-card">
              <div className="row">
                <BookOpen size={16} aria-hidden="true" style={{ color: "var(--forest)" }} />
                <h2>{es ? "Tus habilidades" : "Your skills"}</h2>
              </div>
              {skillRows.length > 0 ? (
                <ul className="skill-mini-list">
                  {skillRows.map((skill) => (
                    <li className="skill-mini-row" key={skill.id}>
                      <span>{skill.label}</span>
                      <span
                        className="ticks"
                        role="img"
                        aria-label={es ? `Nivel ${skill.level} de 5` : `Level ${skill.level} of 5`}
                      >
                        {[1, 2, 3, 4, 5].map((tick) => (
                          <i key={tick} data-on={tick <= skill.level ? "true" : "false"} />
                        ))}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="small muted" style={{ marginTop: "0.5rem" }}>
                  {es
                    ? "Cuando completes lecciones, aquí verás lo que ya puedes demostrar."
                    : "When you complete lessons, you will see what you can show here."}
                </p>
              )}
              <p className="tiny muted" style={{ marginTop: "0.6rem" }}>
                {es
                  ? "Nivel 0 a 5 según evidencia registrada. No es una nota."
                  : "Level 0 to 5 from recorded evidence. It is not a grade."}
              </p>
              <Link className="small link-arrow" href="/skills" style={{ marginTop: "0.55rem", display: "inline-flex" }}>
                {es ? "Ver detalle" : "See details"} <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </section>

            <section className="aside-card review-card">
              <div className="row-between">
                <div className="row" style={{ gap: "0.4rem" }}>
                  <RefreshCw size={16} aria-hidden="true" style={{ color: "var(--forest)" }} />
                  <h2>{es ? "Repaso diario" : "Daily review"}</h2>
                </div>
                {dueReviews > 0 ? (
                  <span className="badge badge-warm">
                    <Flame size={12} aria-hidden="true" /> {dueReviews}
                  </span>
                ) : null}
              </div>
              <p className="small muted">
                {dueReviews > 0
                  ? es
                    ? `Tienes ${dueReviews} concepto${dueReviews === 1 ? "" : "s"} para recordar hoy.`
                    : `You have ${dueReviews} idea${dueReviews === 1 ? "" : "s"} to remember today.`
                  : es
                    ? "Cuando completes hitos, aquí aparecerán repasos cortos."
                    : "When you complete milestones, short reviews appear here."}
              </p>
              <Link className="btn btn-sm btn-quiet" href="/review">
                {dueReviews > 0 ? (es ? "Empezar repaso" : "Start review") : es ? "Ver repasos" : "See reviews"}
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
