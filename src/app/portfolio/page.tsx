import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getProfile, listPortfolio } from "@/lib/db";
import { skillLabel } from "@/lib/curriculum";
import { paths } from "@/content";
import { AppShell } from "@/components/AppShell";
import { EmptyState } from "@/components/ui/EmptyState";
import { JourneyHero } from "@/components/ui/JourneyHero";
import { PortfolioEditor } from "@/components/PortfolioEditor";
import { formatDate, pick, t, type Lang } from "@/lib/i18n";

export const metadata = { title: "My work portfolio" };

export default async function PortfolioPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const entries = await listPortfolio(user.id);
  const projectList = paths.flatMap((path) => path.stages.map((stage) => stage.project));

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <JourneyHero
        art="portfolio"
        tone="lavender"
        eyebrow={es ? "Trabajo demostrado" : "Demonstrated work"}
        title={t(lang, "portfolio.title")}
        description={t(lang, "portfolio.sub")}
      >
        <span className="badge badge-ok">
          {entries.length} {entries.length === 1 ? (es ? "proyecto guardado" : "saved project") : es ? "proyectos guardados" : "saved projects"}
        </span>
        <span className="badge">
          {entries.filter((entry) => entry.is_public).length} {es ? "públicos" : "public"}
        </span>
      </JourneyHero>
      <p className="banner" style={{ marginBottom: "0.8rem" }}>
        {t(lang, "portfolio.certNote")}
      </p>
      <p className="banner privacy-banner" style={{ marginBottom: "1.4rem" }}>
        <strong>{es ? "Tú decides quién lo ve:" : "You decide who sees it:"}</strong>{" "}
        {es
          ? "cada proyecto empieza en privado. Solo se comparte si activas «Publicar en mi portafolio». Nunca mostramos tu correo ni tus datos personales."
          : "every project starts private. It is shared only when you turn on “Publish to my portfolio”. We never show your email or personal details."}
      </p>

      {entries.length === 0 ? (
        <EmptyState
          title={t(lang, "common.empty")}
          description={
            es
              ? "Cuando completes todos los hitos de un proyecto, aparecerá aquí automáticamente. También puedes practicar en el espacio de proyectos."
              : "When you complete every milestone of a project, it appears here automatically. You can also practise in the project workspace."
          }
          actionHref="/paths"
          actionLabel={t(lang, "nav.paths")}
        />
      ) : (
        <div className="collection">
          {entries.map((entry, index) => {
            let skills: string[] = [];
            try {
              skills = JSON.parse(entry.skills ?? "[]") as string[];
            } catch {
              skills = [];
            }
            const project = projectList.find((item) => item.id === entry.project_id);
            return (
              <article className="collection-item" key={entry.id}>
                <div className="collection-index" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </div>
                <div className="stack" style={{ gap: "0.9rem", minWidth: 0 }}>
                  <div className="row-between" style={{ alignItems: "flex-start", flexWrap: "wrap", gap: "0.6rem" }}>
                    <div>
                      <h2 style={{ fontSize: "clamp(1.35rem, 2.5vw, 1.65rem)" }}>{entry.title}</h2>
                      <div className="row" style={{ gap: "0.4rem", flexWrap: "wrap", marginTop: "0.5rem" }}>
                        <span className="badge">{formatDate(entry.created_at, lang)}</span>
                        <span className={`badge ${entry.is_public ? "badge-ok" : ""}`}>
                          {entry.is_public ? t(lang, "portfolio.public") : t(lang, "portfolio.private")}
                        </span>
                        {project ? <span className="badge badge-warm">{pick(project.title, lang)}</span> : null}
                      </div>
                    </div>
                    {entry.is_public ? (
                      <Link className="btn btn-sm btn-quiet" href={`/p/${entry.id}`}>
                        {es ? "Página pública" : "Public page"}
                      </Link>
                    ) : null}
                  </div>

                  {project ? (
                    <p className="small" style={{ maxWidth: "62ch" }}>
                      <strong>{es ? "Problema que resuelve:" : "Problem solved:"}</strong>{" "}
                      {pick(project.problem, lang)}
                    </p>
                  ) : null}

                  <p className="small" style={{ maxWidth: "62ch", color: "var(--ink-2)" }}>
                    {entry.summary}
                  </p>

                  {entry.reflection ? <p className="pull-quote">{entry.reflection}</p> : null}

                  {skills.length > 0 ? (
                    <div>
                      <p className="eyebrow" style={{ marginBottom: "0.4rem" }}>
                        {es ? "Habilidades demostradas" : "Skills demonstrated"}
                      </p>
                      <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                        {[...new Set(skills)].map((skillId) => (
                          <li className="badge" key={skillId}>
                            {pick(skillLabel(skillId), lang)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <details className="portfolio-details">
                    <summary>{es ? "Editar y compartir esta entrada" : "Edit and share this entry"}</summary>
                    <div style={{ marginTop: "1rem", maxWidth: "42rem" }}>
                      <PortfolioEditor
                        entry={{
                          id: entry.id,
                          projectId: entry.project_id,
                          title: entry.title,
                          summary: entry.summary ?? "",
                          reflection: entry.reflection ?? "",
                          deliverable: entry.deliverable ?? "",
                          isPublic: Boolean(entry.is_public),
                        }}
                        lang={lang}
                      />
                    </div>
                  </details>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
