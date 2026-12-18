import { requireRole } from "@/lib/auth";
import { getProfile, impactStats, listUsers, outcomeStats } from "@/lib/db";
import { paths } from "@/content";
import { ACTIVITIES } from "@/content/activities";
import { OPPORTUNITIES, OPPORTUNITY_META } from "@/content/opportunities";
import {
  contentReviewRows,
  listCommunityChallenges,
  listCommunityInterests,
  listModerationReports,
  listOpportunityOverrides,
  listOpportunityRecords,
} from "@/lib/admin-store";
import { AppShell } from "@/components/AppShell";
import { AdminUserTable } from "@/components/AdminUserTable";
import { AdminContentReview } from "@/components/AdminContentReview";
import { AdminModeration } from "@/components/AdminModeration";
import { AdminOpportunities } from "@/components/AdminOpportunities";
import { AdminCommunity } from "@/components/AdminCommunity";
import { pick, t, type Lang } from "@/lib/i18n";

export const metadata = { title: "Administration" };

export default async function AdminPage() {
  const user = await requireRole(["admin"]);
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const users = await listUsers();
  const impact = await impactStats();
  const outcomes = await outcomeStats();
  const reviewRows = await contentReviewRows();
  const reports = await listModerationReports();
  const overrides = await listOpportunityOverrides();
  const records = await listOpportunityRecords();
  const challenges = await listCommunityChallenges(true);
  const interests = await listCommunityInterests();
  const pathOptions = paths.map((path) => ({ id: path.id, title: pick(path.title, lang) }));
  const staticItems = OPPORTUNITIES.map((item) => ({
    id: item.id,
    name: item.name,
    organization: item.organization,
    url: item.url,
    verified: item.verified,
    deadlineEn: item.deadline.en,
    deadlineEs: item.deadline.es,
    category: OPPORTUNITY_META[item.id]?.category ?? "scholarship",
  }));

  const contentRows = paths.map((path) => {
    const milestones = path.stages.flatMap((stage) => stage.project.milestones);
    const translated = milestones.filter((milestone) => milestone.title.es).length;
    const reviewed = reviewRows.filter(
      (row) => row.content_type === "milestone" && row.path_id === path.id && row.status === "approved",
    ).length;
    return {
      id: path.id,
      title: pick(path.title, lang),
      milestones: milestones.length,
      checks: milestones.reduce((n, milestone) => n + milestone.handsOn.checks.length, 0),
      translated,
      coverage: Math.round((translated / milestones.length) * 100),
      activities: milestones.reduce((n, milestone) => n + (ACTIVITIES[milestone.id]?.length ?? 0), 0),
      reviewed,
    };
  });

  const metrics = [
    { label: lang === "es" ? "Estudiantes" : "Learners", value: impact.learners },
    { label: lang === "es" ? "Activos (30 días)" : "Active (30 days)", value: impact.activeLearners },
    { label: lang === "es" ? "Rutas iniciadas" : "Paths started", value: impact.enrollments },
    { label: lang === "es" ? "Hitos iniciados" : "Milestones started", value: impact.lessonsStarted },
    { label: lang === "es" ? "Hitos completados" : "Milestones completed", value: impact.milestonesCompleted },
    { label: lang === "es" ? "Proyectos publicados" : "Projects published", value: impact.publicProjects },
    { label: lang === "es" ? "Sesiones sin conexión" : "Offline sessions", value: impact.offlineSessions },
    { label: lang === "es" ? "Proyectos iniciados" : "Projects started", value: impact.projectsStarted },
    { label: lang === "es" ? "Precisión de práctica" : "Practice accuracy", value: outcomes.practiceAccuracy === null ? "—" : `${outcomes.practiceAccuracy}%` },
    { label: lang === "es" ? "Repasos recordados" : "Reviews remembered", value: outcomes.reviewsCompleted ? `${outcomes.reviewsRemembered}/${outcomes.reviewsCompleted}` : "—" },
    { label: lang === "es" ? "Confianza media" : "Average confidence", value: outcomes.averageConfidence === null ? "—" : `${outcomes.averageConfidence}/5` },
    { label: lang === "es" ? "Entregas de proyecto" : "Project submissions", value: outcomes.projectSubmissions },
  ];

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        <header>
          <p className="eyebrow">{lang === "es" ? "Administración" : "Administration"}</p>
          <h1 style={{ fontSize: "clamp(2rem, 4vw, 3rem)", marginTop: "0.5rem" }}>{t(lang, "admin.title")}</h1>
          <p className="lede" style={{ marginTop: "0.8rem", maxWidth: "56ch" }}>
            {t(lang, "admin.impactNote")}
          </p>
        </header>

        <section>
          <div className="section-head">
            <div>
              <p className="eyebrow">{t(lang, "admin.impact")}</p>
              <h2 style={{ marginTop: "0.35rem" }}>
                {lang === "es" ? "Trabajo demostrado, no clics" : "Demonstrated work, not clicks"}
              </h2>
            </div>
            <span className="mono" style={{ fontSize: "0.64rem", color: "var(--ink-3)" }}>
              {lang === "es" ? "AGREGADO · SIN DATOS PERSONALES" : "AGGREGATED · NO PERSONAL DATA"}
            </span>
          </div>
          <dl className="metric-strip">
            {metrics.map((item) => (
              <div key={item.label} style={{ padding: "1rem 1rem 1.1rem 0" }}>
                <dt className="eyebrow">{item.label}</dt>
                <dd className="big-count" style={{ fontSize: "2rem" }}>
                  {String(item.value).padStart(2, "0")}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section>
          <div className="section-head">
            <div>
              <p className="eyebrow">{t(lang, "admin.content")}</p>
              <h2 style={{ marginTop: "0.35rem" }}>
                {lang === "es" ? "Cobertura y revisión" : "Coverage and review"}
              </h2>
            </div>
          </div>
          <div className="table-wrap">
            <table className="table-stack">
              <thead>
                <tr>
                  <th scope="col">{t(lang, "paths.title")}</th>
                  <th scope="col">{t(lang, "paths.milestones")}</th>
                  <th scope="col">{lang === "es" ? "Pruebas" : "Checks"}</th>
                  <th scope="col">{lang === "es" ? "Actividades" : "Activities"}</th>
                  <th scope="col">{lang === "es" ? "Revisión docente" : "Educator review"}</th>
                  <th scope="col" style={{ textAlign: "right" }}>{t(lang, "admin.translation")}</th>
                </tr>
              </thead>
              <tbody>
                {contentRows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.title}</td>
                    <td className="mono" data-label={t(lang, "paths.milestones")}>{String(row.milestones).padStart(2, "0")}</td>
                    <td className="mono" data-label={lang === "es" ? "Pruebas" : "Checks"}>{String(row.checks).padStart(2, "0")}</td>
                    <td className="mono" data-label={lang === "es" ? "Actividades" : "Activities"}>{String(row.activities).padStart(2, "0")}</td>
                    <td data-label={lang === "es" ? "Revisión docente" : "Educator review"}>
                      <span className="chip">{row.reviewed}/{row.milestones} {lang === "es" ? "revisados" : "reviewed"}</span>
                    </td>
                    <td className="cell-right" data-label={t(lang, "admin.translation")}>
                      <span className={`chip ${row.coverage === 100 ? "chip-ok" : "chip-warn"}`}>
                        {row.coverage}% · {row.translated}/{row.milestones}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="tiny muted" style={{ marginTop: "0.7rem", maxWidth: "68ch" }}>
            {lang === "es"
              ? "Las lecciones están en inglés y español; una prueba automática revisa los campos localizados de todas las rutas. Ningún contenido se muestra como revisado por docentes sin una revisión guardada abajo. El estado editorial empieza en borrador y cambia solo cuando una persona revisora guarda su identidad, fecha y notas."
              : "Lessons are available in English and Spanish; an automated check tests localized fields in every path. No content is shown as educator-reviewed without a saved review below. Editorial status starts as draft and changes only when a reviewer saves their identity, date and notes."}
          </p>
        </section>

        <section>
          <div className="section-head">
            <div>
              <p className="eyebrow">{lang === "es" ? "Revisión de contenido" : "Content review"}</p>
              <h2 style={{ marginTop: "0.35rem" }}>{lang === "es" ? "Flujo de aprobación" : "Approval workflow"}</h2>
            </div>
          </div>
          <AdminContentReview rows={reviewRows} lang={lang} pathTitles={Object.fromEntries(pathOptions.map((path) => [path.id, path.title]))} />
        </section>

        <section>
          <div className="section-head">
            <div>
              <p className="eyebrow">{lang === "es" ? "Moderación" : "Moderation"}</p>
              <h2 style={{ marginTop: "0.35rem" }}>{lang === "es" ? "Reportes de círculos" : "Circle reports"}</h2>
            </div>
            <span className="badge">{reports.filter((report) => report.status === "open").length} {lang === "es" ? "abiertos" : "open"}</span>
          </div>
          <AdminModeration reports={reports} lang={lang} />
        </section>

        <section>
          <div className="section-head">
            <div>
              <p className="eyebrow">{lang === "es" ? "Oportunidades" : "Opportunities"}</p>
              <h2 style={{ marginTop: "0.35rem" }}>{lang === "es" ? "Gestión y verificación" : "Management and verification"}</h2>
            </div>
          </div>
          <AdminOpportunities staticItems={staticItems} overrides={overrides} records={records} lang={lang} />
        </section>

        <section>
          <div className="section-head">
            <div>
              <p className="eyebrow">{lang === "es" ? "Impacto comunitario" : "Community impact"}</p>
              <h2 style={{ marginTop: "0.35rem" }}>{lang === "es" ? "Piloto controlado" : "Controlled pilot"}</h2>
            </div>
          </div>
          <AdminCommunity challenges={challenges} interests={interests} pathOptions={pathOptions} lang={lang} />
        </section>

        <section>
          <div className="section-head">
            <div>
              <p className="eyebrow">{t(lang, "admin.users")}</p>
              <h2 style={{ marginTop: "0.35rem" }}>{lang === "es" ? "Personas" : "People"}</h2>
            </div>
          </div>
          <AdminUserTable users={users} currentUserId={user.id} lang={lang} />
        </section>

        <div className="split">
          <section>
            <div className="section-head">
              <div>
                <p className="eyebrow">{t(lang, "admin.health")}</p>
                <h2 style={{ marginTop: "0.35rem" }}>{lang === "es" ? "Estado" : "Status"}</h2>
              </div>
            </div>
            <dl className="def-list">
              {[
                {
                  term: lang === "es" ? "Base de datos" : "Database",
                  def: process.env.DATABASE_PATH ? "custom path (SQLite)" : ".data/openlearn.db (SQLite)",
                },
                {
                  term: lang === "es" ? "Tutor de IA" : "AI tutor",
                  def: process.env.GEMINI_API_KEY
                    ? lang === "es" ? "conectado" : "connected"
                    : lang === "es" ? "no configurado · pistas preparadas" : "not configured · prepared hints",
                },
                {
                  term: lang === "es" ? "Contenido" : "Content",
                  def: `${paths.length} ${lang === "es" ? "rutas publicadas" : "published paths"}`,
                },
                {
                  term: lang === "es" ? "Datos" : "Privacy",
                  def: lang === "es" ? "exportación y borrado activos" : "export and deletion enabled",
                },
              ].map((item) => (
                <div key={item.term}>
                  <dt className="eyebrow">{item.term}</dt>
                  <dd className="small">{item.def}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <div className="section-head">
              <div>
                <p className="eyebrow">{lang === "es" ? "Principio" : "Principle"}</p>
                <h2 style={{ marginTop: "0.35rem" }}>{lang === "es" ? "La métrica real" : "The real metric"}</h2>
              </div>
            </div>
            <p className="pull-quote" style={{ maxWidth: "34ch" }}>
              {lang === "es"
                ? "¿Cuántas personas adquirieron habilidades prácticas que antes no tenían acceso a aprender?"
                : "How many people gained practical skills they previously had no access to learn?"}
            </p>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
