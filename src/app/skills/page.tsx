import Link from "next/link";
import { ArrowRight, Brain } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getEnrollments, getProfile, getProgress, listPortfolio } from "@/lib/db";
import { knowledgeBySubject } from "@/lib/adaptive";
import { findMilestone } from "@/lib/curriculum";
import { dueMemoryItems, ensureMemoryItems } from "@/lib/learning-store";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { formatDate, pick, type Lang } from "@/lib/i18n";

export const metadata = { title: "Skills and evidence" };

const STATE_LABEL: Record<string, { en: string; es: string }> = {
  not_started: { en: "Not started", es: "Sin empezar" },
  learning: { en: "Learning", es: "Aprendiendo" },
  practiced: { en: "Practised", es: "Practicado" },
  demonstrated: { en: "Demonstrated", es: "Demostrado" },
  needs_review: { en: "Needs review", es: "Necesita repaso" },
};

export default async function SkillsPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const progress = await getProgress(user.id);
  const enrolled = await getEnrollments(user.id);
  const portfolio = await listPortfolio(user.id);
  const groups = await knowledgeBySubject(user.id);
  await ensureMemoryItems(user.id, progress);
  const due = (await dueMemoryItems(user.id))
    .map((item) => {
      const found = findMilestone(item.item_id);
      return found ? { item, row: found.milestone, path: found.path } : null;
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const visibleGroups = groups.filter((group) => {
    if (enrolled.length === 0) return true;
    const hasEvidence = group.concepts.some((entry) => entry.state !== "not_started");
    return enrolled.includes(group.subject.pathId ?? "") || hasEvidence;
  });
  const shownGroups = visibleGroups.length > 0 ? visibleGroups : groups;

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        <PageHeader
          eyebrow={es ? "Habilidades y evidencia" : "Skills and evidence"}
          title={es ? "Lo que puedes demostrar, y cómo lo sabemos." : "What you can demonstrate, and how we know."}
          description={
            es
              ? "Cada estado viene de evidencia registrada: práctica validada, explicación propia, proyecto aplicado y repaso espaciado. No es una nota ni una medida de inteligencia."
              : "Each state comes from recorded evidence: validated practice, your own explanation, applied project work and spaced review. It is not a grade or a measure of intelligence."
          }
        />

        <p className="banner">
          {es ? "El dominio se estima de 0 a 100 con máximo 35 puntos por lección completada. Leer o abrir una lección no da dominio; una sola respuesta correcta tampoco. " : "Mastery is estimated from 0 to 100 with a maximum of 35 points for a completed lesson. Reading or opening a lesson gives no mastery, and neither does one correct answer. "}
          <Link href="/knowledge" style={{ color: "var(--forest)", fontWeight: 600 }}>
            {es ? "Ver el mapa completo" : "See the full map"} →
          </Link>
        </p>

        {shownGroups.map((group) => (
          <section key={group.subject.id} className="stack">
            <div className="section-head">
              <div>
                <p className="eyebrow">{es ? "Materia" : "Subject"}</p>
                <h2 style={{ marginTop: "0.3rem" }}>{pick(group.subject.label, lang)}</h2>
              </div>
              <span className="small muted">
                {group.concepts.filter((entry) => entry.state === "demonstrated").length} / {group.concepts.length}{" "}
                {es ? "demostrados" : "demonstrated"}
              </span>
            </div>
            <div className="table-wrap">
              <table className="table-stack">
                <caption className="sr-only">{pick(group.subject.label, lang)}</caption>
                <thead>
                  <tr>
                    <th scope="col">{es ? "Concepto" : "Concept"}</th>
                    <th scope="col">{es ? "Estado" : "State"}</th>
                    <th scope="col">{es ? "Estimación" : "Estimate"}</th>
                    <th scope="col">{es ? "Evidencia principal" : "Main evidence"}</th>
                  </tr>
                </thead>
                <tbody>
                  {group.concepts.map((entry) => (
                    <tr key={entry.concept.id}>
                      <th scope="row" style={{ fontWeight: 600 }}>
                        {pick(entry.concept.label, lang)}
                      </th>
                      <td data-label={es ? "Estado" : "State"}>
                        <span className={`badge ${entry.state === "demonstrated" ? "badge-ok" : entry.state === "needs_review" ? "badge-warm" : ""}`}>
                          {STATE_LABEL[entry.state]?.[lang] ?? entry.state}
                        </span>
                      </td>
                      <td data-label={es ? "Estimación" : "Estimate"}>{entry.score}%</td>
                      <td data-label={es ? "Evidencia principal" : "Main evidence"} className="small muted">
                        {entry.evidenceLabels.length > 0
                          ? pick(entry.evidenceLabels[0], lang)
                          : es ? "Sin evidencia todavía" : "No evidence yet"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}

        <div className="split">
          <section className="stack">
            <h2 style={{ fontSize: "1.35rem" }}>{es ? "Evidencia práctica: proyectos entregados" : "Practical evidence: submitted projects"}</h2>
            {portfolio.length === 0 ? (
              <p className="small muted">
                {es
                  ? "Todavía no hay evidencia práctica. Completa los hitos de un proyecto y entrégalo en su espacio de trabajo para añadirlo."
                  : "There is no practical evidence yet. Finish a project's milestones and submit it in its workspace to add it."}
              </p>
            ) : (
              <ul className="stack" style={{ listStyle: "none", padding: 0, gap: "0.55rem" }}>
                {portfolio.slice(0, 8).map((entry) => (
                  <li key={entry.id} className="row-between" style={{ gap: "0.75rem", flexWrap: "wrap", borderBottom: "1px solid var(--rule-soft)", paddingBottom: "0.55rem" }}>
                    <div>
                      <p style={{ fontWeight: 600 }}>{entry.title}</p>
                      <p className="tiny muted">
                        {es ? "Actualizado " : "Updated "}
                        {formatDate(entry.updated_at, lang)}
                      </p>
                    </div>
                    <Link className="btn btn-sm btn-quiet" href="/portfolio">
                      {es ? "Ver portafolio" : "View portfolio"}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="row" style={{ flexWrap: "wrap" }}>
              <Link className="btn btn-sm" href="/projects">
                {es ? "Ir a proyectos" : "Go to projects"} <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <Link className="btn btn-sm btn-quiet" href="/workspace">
                {es ? "Abrir espacios de trabajo" : "Open workspaces"}
              </Link>
            </div>
            <p className="tiny muted">
              {es
                ? "La evaluación de proyectos combina comprobaciones automáticas con tu autoevaluación. No fue revisada por un docente."
                : "Project evaluation combines automatic checks with your self-assessment. It was not reviewed by an educator."}
            </p>
          </section>

          <section className="stack">
            <div className="row" style={{ gap: "0.5rem" }}>
              <Brain size={18} aria-hidden="true" style={{ color: "var(--forest)" }} />
              <h2 style={{ fontSize: "1.35rem" }}>{es ? "Repaso espaciado" : "Spaced review"}</h2>
            </div>
            <p className="small muted">
              {es
                ? "Los intervalos empiezan el mismo día, 1, 3, 7, 14 y 30 días y se adaptan a tu desempeño. No son valores óptimos universales."
                : "Intervals start with same-day, 1, 3, 7, 14 and 30 days and adapt to your performance. They are not universal optimal values."}
            </p>
            {due.length === 0 ? (
              <p className="small" style={{ fontWeight: 600 }}>
                {es ? "No hay repasos pendientes hoy. Estás al día." : "No reviews due today. You're all caught up."}
              </p>
            ) : (
              <>
                <ul className="review-list">
                  {due.slice(0, 5).map((entry) => (
                    <li key={entry.item.item_id}>
                      <span style={{ fontWeight: 600 }}>{pick(entry.row.title, lang)}</span>
                      <span className="tiny muted">
                        {es ? "Vence " : "Due "}
                        {formatDate(entry.item.due_at, lang)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div>
                  <Link className="btn btn-sm btn-primary" href="/review">
                    {es ? "Empezar repaso diario" : "Start daily review"}
                  </Link>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
