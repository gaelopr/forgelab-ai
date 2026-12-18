import { requireRole } from "@/lib/auth";
import { cohortRows, getProfile, milestoneStats } from "@/lib/db";
import { findMilestone } from "@/lib/curriculum";
import { AppShell } from "@/components/AppShell";
import { FeedbackForm } from "@/components/FeedbackForm";
import { formatDate, pick, t, type Lang } from "@/lib/i18n";

export const metadata = { title: "Educator dashboard" };

export default async function EducatorPage() {
  const user = await requireRole(["educator", "admin"]);
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const students = await cohortRows();
  const stats = await milestoneStats();

  const gaps = stats
    .map((row) => {
      const found = findMilestone(row.milestone_id);
      return found ? { ...row, found } : null;
    })
    .filter((row) => row !== null)
    .sort((a, b) => a.completed / Math.max(1, a.started) - b.completed / Math.max(1, b.started))
    .slice(0, 6);

  const totalCompleted = students.reduce((sum, student) => sum + Number(student.completed), 0);

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        <header>
          <p className="eyebrow">{lang === "es" ? "Docente" : "Educator"}</p>
          <h1 style={{ fontSize: "clamp(2rem, 4vw, 3rem)", marginTop: "0.5rem" }}>{t(lang, "educator.title")}</h1>
          <p className="lede" style={{ marginTop: "0.8rem", maxWidth: "56ch" }}>
            {t(lang, "educator.privacy")}
          </p>
        </header>

        <dl className="metric-strip">
          {[
            { label: lang === "es" ? "Estudiantes" : "Students", value: students.length },
            { label: lang === "es" ? "Hitos completados" : "Milestones completed", value: totalCompleted },
            { label: lang === "es" ? "Rutas abiertas" : "Paths open", value: 3 },
            { label: lang === "es" ? "Brechas" : "Gaps found", value: gaps.length },
          ].map((item) => (
            <div key={item.label} style={{ padding: "1rem 1rem 1.1rem 0" }}>
              <dt className="eyebrow">{item.label}</dt>
              <dd className="big-count" style={{ fontSize: "2rem" }}>
                {String(item.value).padStart(2, "0")}
              </dd>
            </div>
          ))}
        </dl>

        <section>
          <div className="section-head">
            <div>
              <p className="eyebrow">{lang === "es" ? "Grupo" : "Cohort"}</p>
              <h2 style={{ marginTop: "0.35rem" }}>{t(lang, "educator.students")}</h2>
            </div>
            <span className="mono" style={{ fontSize: "0.64rem", color: "var(--ink-3)" }}>
              {lang === "es" ? "SOLO PROGRESO · SIN NOTAS" : "PROGRESS ONLY · NO GRADES"}
            </span>
          </div>
          {students.length === 0 ? (
            <p className="small muted">{t(lang, "common.empty")}</p>
          ) : (
            <div className="table-wrap">
              <table className="table-stack">
                <thead>
                  <tr>
                    <th scope="col">{t(lang, "common.name")}</th>
                    <th scope="col">{t(lang, "paths.milestones")}</th>
                    <th scope="col" style={{ textAlign: "right" }}>{t(lang, "dashboard.activity")}</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id}>
                      <th scope="row" style={{ fontWeight: 600 }}>
                        {student.name}
                        <span className="hint" style={{ display: "block", fontWeight: 400 }}>{student.email}</span>
                      </th>
                      <td data-label={t(lang, "paths.milestones")}>
                        {String(student.completed).padStart(2, "0")} / {String(student.started).padStart(2, "0")}{" "}
                        <span className="muted small">{lang === "es" ? "completados" : "completed"}</span>
                      </td>
                      <td
                        className="mono"
                        data-label={t(lang, "dashboard.activity")}
                        style={{ textAlign: "right", fontSize: "0.66rem", color: "var(--ink-3)" }}
                      >
                        {student.last_active ? formatDate(student.last_active, lang).toUpperCase() : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="split">
          <section>
            <div className="section-head">
              <div>
                <p className="eyebrow">{lang === "es" ? "Dónde se detienen" : "Where learners stop"}</p>
                <h2 style={{ marginTop: "0.35rem" }}>{t(lang, "educator.gaps")}</h2>
              </div>
            </div>
            <p className="small muted" style={{ maxWidth: "48ch", marginBottom: "1rem" }}>
              {lang === "es"
                ? "Hitos con más abandono. Úsalo para preparar una sesión, no para calificar."
                : "Milestones with the most drop-off. Use it to prepare a session, not to grade."}
            </p>
            {gaps.length === 0 ? (
              <p className="small muted">{t(lang, "common.empty")}</p>
            ) : (
              <div className="table-wrap">
                <table className="table-stack">
                  <thead>
                    <tr>
                      <th scope="col">{t(lang, "paths.milestones")}</th>
                      <th scope="col" style={{ textAlign: "right" }}>{lang === "es" ? "Iniciados" : "Started"}</th>
                      <th scope="col" style={{ textAlign: "right" }}>{lang === "es" ? "Completados" : "Completed"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gaps.map((gap) => (
                      <tr key={gap.milestone_id}>
                        <th scope="row" style={{ fontWeight: 600 }}>
                          {pick(gap.found.milestone.title, lang)}
                          <span className="hint" style={{ display: "block", fontWeight: 400 }}>
                            {pick(gap.found.path.title, lang)}
                          </span>
                        </th>
                        <td
                          className="mono"
                          data-label={lang === "es" ? "Iniciados" : "Started"}
                          style={{ textAlign: "right" }}
                        >
                          {String(gap.started).padStart(2, "0")}
                        </td>
                        <td
                          className="mono"
                          data-label={lang === "es" ? "Completados" : "Completed"}
                          style={{ textAlign: "right" }}
                        >
                          {String(gap.completed).padStart(2, "0")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section>
            <div className="section-head">
              <div>
                <p className="eyebrow">{lang === "es" ? "Mensaje privado" : "Private note"}</p>
                <h2 style={{ marginTop: "0.35rem" }}>{t(lang, "educator.feedback")}</h2>
              </div>
            </div>
            {students.length === 0 ? (
              <p className="small muted">{t(lang, "common.empty")}</p>
            ) : (
              <div className="stack">
                {students.map((student) => (
                  <details key={student.id} style={{ borderTop: "1px solid var(--rule)", paddingTop: "0.7rem" }}>
                    <summary className="small" style={{ cursor: "pointer" }}>
                      {student.name}
                    </summary>
                    <div style={{ marginTop: "0.8rem" }}>
                      <FeedbackForm studentId={student.id} studentName={student.name} lang={lang} />
                    </div>
                  </details>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
