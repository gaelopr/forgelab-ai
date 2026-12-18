import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getEnrollments, getProfile, getProgress } from "@/lib/db";
import { paths } from "@/content";
import { allMilestones, getPath, pathProgress } from "@/lib/curriculum";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { pick, type Lang } from "@/lib/i18n";

export const metadata = { title: "My learning paths" };

export default async function LearningPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const progress = await getProgress(user.id);
  const enrolledIds = await getEnrollments(user.id);
  const enrolled = enrolledIds.map(getPath).filter((path) => path !== undefined);
  const others = paths.filter((path) => !enrolledIds.includes(path.id));

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <PageHeader
        eyebrow={es ? "Mi aprendizaje" : "My learning"}
        title={es ? "Mis rutas de aprendizaje" : "My learning paths"}
        description={
          es
            ? "Retoma donde lo dejaste. Tu progreso se guarda aunque hagas una pausa."
            : "Pick up where you left off. Your progress is saved even if you take a break."
        }
        action={
          <>
            <Link className="btn btn-quiet" href="/blueprint">
              <Sparkles size={16} aria-hidden="true" /> {es ? "Mi plan de aprendizaje" : "My learning blueprint"}
            </Link>
            <Link className="btn btn-primary" href="/paths">
              {es ? "Explorar rutas" : "Explore paths"}
            </Link>
          </>
        }
      />

      {enrolled.length === 0 ? (
        <EmptyState
          title={es ? "Tu camino de aprendizaje empieza aquí." : "Your learning journey starts here."}
          description={
            es
              ? "Elige una materia y completa tu primer proyecto práctico."
              : "Choose a subject and complete your first practical project."
          }
          actionHref="/paths"
          actionLabel={es ? "Explorar rutas de aprendizaje" : "Explore learning paths"}
        />
      ) : (
        <div className="path-cards">
          {enrolled.map((path) => {
            const stats = pathProgress(path, progress);
            const milestones = allMilestones(path);
            return (
              <article className="ui-card stack" key={path.id} style={{ gap: "0.85rem" }}>
                <div className="row-between" style={{ alignItems: "flex-start" }}>
                  <div>
                    <p className="eyebrow">{es ? "Ruta activa" : "Active path"}</p>
                    <h2 style={{ fontSize: "1.3rem", marginTop: "0.25rem" }}>
                      <Link href={`/paths/${path.id}`} style={{ color: "inherit", textDecoration: "none" }}>
                        {pick(path.title, lang)}
                      </Link>
                    </h2>
                  </div>
                  <span className="badge">{path.hours}h</span>
                </div>
                <p className="small muted">{pick(path.tagline, lang)}</p>
                <ProgressBar
                  value={stats.percent}
                  label={`${stats.completed} / ${stats.total} ${es ? "hitos" : "milestones"}`}
                />
                {stats.next ? (
                  <div className="banner" style={{ display: "grid", gap: "0.2rem" }}>
                    <span className="eyebrow">{es ? "Siguiente hito" : "Next milestone"}</span>
                    <strong>{pick(stats.next.title, lang)}</strong>
                    <span className="small muted">
                      {pick(stats.next.building, lang)} · {stats.next.minutes} {es ? "min" : "min"}
                    </span>
                  </div>
                ) : (
                  <p className="small" style={{ color: "var(--success)", fontWeight: 600 }}>
                    {es ? "Completaste todos los hitos de esta ruta." : "You completed every milestone in this path."}
                  </p>
                )}
                <div className="row" style={{ flexWrap: "wrap" }}>
                  {stats.next ? (
                    <Link className="btn btn-primary" href={`/learn/${path.id}/${stats.next.id}`}>
                      {es ? "Continuar" : "Continue"} <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  ) : null}
                  <Link className="btn btn-quiet" href={`/paths/${path.id}`}>
                    {es ? "Ver detalles" : "View details"}
                  </Link>
                  <Link className="btn btn-quiet" href="/offline">
                    {es ? "Descargar sin conexión" : "Download for offline"}
                  </Link>
                </div>
                <p className="tiny muted">
                  {milestones.filter((milestone) => milestone.offline).length} / {milestones.length}{" "}
                  {es ? "hitos disponibles sin conexión" : "milestones available offline"}
                </p>
              </article>
            );
          })}
        </div>
      )}

      {others.length > 0 ? (
        <section style={{ marginTop: "2.4rem" }} aria-labelledby="more-paths-heading">
          <div className="section-head">
            <h2 id="more-paths-heading">{es ? "Más rutas para explorar" : "More paths to explore"}</h2>
            <Link className="small" href="/paths" style={{ color: "var(--forest)", fontWeight: 600 }}>
              {es ? "Ver biblioteca" : "View library"} <ArrowRight size={14} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px" }} />
            </Link>
          </div>
          <div className="upcoming-list">
            {others.map((path) => (
              <Link className="upcoming-item" href={`/paths/${path.id}`} key={path.id} style={{ textDecoration: "none" }}>
                <span className="badge" style={{ marginBottom: "0.4rem" }}>{path.hours}h</span>
                <strong style={{ color: "var(--ink)" }}>{pick(path.title, lang)}</strong>
                <span>{pick(path.tagline, lang)}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </AppShell>
  );
}
