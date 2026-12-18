"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, ExternalLink, Map as MapIcon } from "lucide-react";
import type { Lang } from "@/lib/i18n";
type MasteryState = "not_started" | "learning" | "practiced" | "demonstrated" | "needs_review";

export interface MapEntry {
  concept: {
    id: string;
    label: { en: string; es?: string };
    summary: { en: string; es?: string };
    subject: string;
    prerequisites: string[];
    pathId?: string;
    milestoneIds?: string[];
  };
  state: MasteryState;
  score: number;
  evidence: {
    lesson: number;
    practice: number;
    explanation: number;
    application: number;
    review: number;
  };
  evidenceLabels: { en: string; es: string }[];
  nextReviewAt: number | null;
  overdue: boolean;
  availableHref: string | null;
  availability: "available" | "locked" | "unpublished";
}

export interface MapSubjectGroup {
  subject: { id: string; label: { en: string; es?: string }; description: { en: string; es?: string }; pathId?: string };
  concepts: MapEntry[];
}

const STATE_LABEL: Record<MasteryState, { en: string; es: string }> = {
  not_started: { en: "Not started", es: "Sin empezar" },
  learning: { en: "Currently learning", es: "Aprendiendo" },
  practiced: { en: "Practiced", es: "Practicado" },
  demonstrated: { en: "Demonstrated", es: "Demostrado" },
  needs_review: { en: "Needs review", es: "Necesita repaso" },
};

const EVIDENCE_LABEL: Record<string, { en: string; es: string }> = {
  lesson: { en: "Lesson task", es: "Tarea de lección" },
  practice: { en: "Validated practice", es: "Práctica validada" },
  explanation: { en: "Own explanation", es: "Explicación propia" },
  application: { en: "Project application", es: "Aplicación en proyecto" },
  review: { en: "Delayed review", es: "Repaso espaciado" },
};

export function KnowledgeMapView({
  lang,
  groups,
}: {
  lang: Lang;
  groups: MapSubjectGroup[];
}) {
  const es = lang === "es";
  const [activeSubject, setActiveSubject] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const allEntries = useMemo(() => groups.flatMap((group) => group.concepts), [groups]);
  const byId = useMemo(() => new Map(allEntries.map((entry) => [entry.concept.id, entry])), [allEntries]);
  const visibleGroups = activeSubject === "all" ? groups : groups.filter((group) => group.subject.id === activeSubject);
  const selected =
    (selectedId ? byId.get(selectedId) : null) ??
    allEntries.find((entry) => entry.state === "needs_review") ??
    allEntries.find((entry) => entry.state === "demonstrated") ??
    allEntries[0] ??
    null;

  const counts = {
    demonstrated: allEntries.filter((entry) => entry.state === "demonstrated").length,
    review: allEntries.filter((entry) => entry.state === "needs_review").length,
    active: allEntries.filter((entry) => entry.state === "learning" || entry.state === "practiced").length,
    started: allEntries.filter((entry) => entry.state !== "not_started").length,
  };

  function loc(value: { en: string; es?: string } | undefined) {
    if (!value) return "";
    return es && value.es ? value.es : value.en;
  }

  function formatDue(dueAt: number) {
    return new Intl.DateTimeFormat(es ? "es-ES" : "en-GB", { day: "numeric", month: "short" }).format(new Date(dueAt));
  }

  return (
    <div className="stack-lg">
      <section className="metric-grid" aria-label={es ? "Resumen del mapa" : "Map overview"}>
        <div className="metric-card">
          <p className="big-count">{String(counts.demonstrated).padStart(2, "0")}</p>
          <p>{es ? "Conceptos demostrados" : "Concepts demonstrated"}</p>
        </div>
        <div className="metric-card">
          <p className="big-count">{String(counts.active).padStart(2, "0")}</p>
          <p>{es ? "En aprendizaje o practicados" : "Learning or practised"}</p>
        </div>
        <div className="metric-card">
          <p className="big-count">{String(counts.review).padStart(2, "0")}</p>
          <p>{es ? "Necesitan repaso" : "Need review"}</p>
        </div>
        <div className="metric-card">
          <p className="big-count">{String(counts.started).padStart(2, "0")} / {allEntries.length}</p>
          <p>{es ? "Conceptos con evidencia" : "Concepts with evidence"}</p>
        </div>
      </section>

      <div className="filter-chips" role="group" aria-label={es ? "Filtrar por materia" : "Filter by subject"}>
        <button className="filter-chip" type="button" aria-pressed={activeSubject === "all"} onClick={() => setActiveSubject("all")}>
          {es ? "Todas las materias" : "All subjects"}
        </button>
        {groups.map((group) => (
          <button
            key={group.subject.id}
            className="filter-chip"
            type="button"
            aria-pressed={activeSubject === group.subject.id}
            onClick={() => setActiveSubject(group.subject.id)}
          >
            {loc(group.subject.label)}
          </button>
        ))}
      </div>

      <div className="dash-layout">
        <div className="stack-lg" style={{ minWidth: 0 }}>
          {visibleGroups.map((group) => (
            <section className="map-subject" key={group.subject.id}>
              <div className="row-between" style={{ alignItems: "flex-start" }}>
                <div>
                  <p className="eyebrow">{loc(group.subject.label)}</p>
                  <p className="small muted" style={{ maxWidth: "60ch", marginTop: "0.25rem" }}>
                    {loc(group.subject.description)}
                  </p>
                </div>
                <span className="badge">
                  {group.concepts.filter((entry) => entry.state === "demonstrated").length} / {group.concepts.length}{" "}
                  {es ? "demostrados" : "demonstrated"}
                </span>
              </div>
              <div className="map-concepts">
                {group.concepts.map((entry) => {
                  const state = entry.state;
                  return (
                    <button
                      key={entry.concept.id}
                      type="button"
                      className="concept-node"
                      data-state={state}
                      data-selected={selected?.concept.id === entry.concept.id ? "true" : "false"}
                      aria-pressed={selected?.concept.id === entry.concept.id}
                      onClick={() => setSelectedId(entry.concept.id)}
                    >
                      <span style={{ fontWeight: 600 }}>{loc(entry.concept.label)}</span>
                      <span className="concept-meta">{STATE_LABEL[state][lang]}</span>
                      <span className="mastery-meter" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((tick) => (
                          <i
                            key={tick}
                            data-on={entry.score >= tick * 20 ? "true" : "false"}
                            data-state={state}
                          />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
          {visibleGroups.length === 0 ? (
            <p className="small muted">{es ? "No hay conceptos en esta materia." : "There are no concepts in this subject."}</p>
          ) : null}
        </div>

        <aside className="dash-aside">
          {selected ? (
            <section className="map-detail stack" aria-live="polite">
              <p className="eyebrow">{es ? "Concepto seleccionado" : "Selected concept"}</p>
              <h2 style={{ fontSize: "1.35rem" }}>{loc(selected.concept.label)}</h2>
              <p className="small muted">{loc(selected.concept.summary)}</p>
              <div className="row" style={{ gap: "0.4rem" }}>
                <span className={`badge ${selected.state === "demonstrated" ? "badge-ok" : selected.state === "needs_review" ? "badge-warm" : ""}`}>
                  {STATE_LABEL[selected.state][lang]}
                </span>
                <span className="badge">
                  {es ? "Estimación" : "Estimate"} {selected.score}%
                </span>
              </div>
              <p className="tiny muted">
                {es
                  ? "Estimación educativa basada en evidencia, no una nota ni una medida de inteligencia."
                  : "An educational estimate from evidence, not a grade or a measure of intelligence."}
              </p>

              <div>
                <p className="eyebrow" style={{ marginBottom: "0.4rem" }}>
                  {es ? "De dónde sale la estimación" : "Where the estimate comes from"}
                </p>
                <div className="evidence-breakdown">
                  {(["lesson", "practice", "explanation", "application", "review"] as const).map((key) => (
                    <div className="evidence-part" key={key}>
                      <strong>{selected.evidence[key]}</strong>
                      <span>{EVIDENCE_LABEL[key][lang]}</span>
                    </div>
                  ))}
                </div>
              </div>

              {selected.evidenceLabels.length > 0 ? (
                <div>
                  <p className="eyebrow" style={{ marginBottom: "0.4rem" }}>
                    {es ? "Evidencia registrada" : "Recorded evidence"}
                  </p>
                  <ul className="evidence-list">
                    {selected.evidenceLabels.map((label, index) => (
                      <li key={index}>{loc(label)}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="small muted">
                  {es
                    ? "Aún no hay evidencia de este concepto. Abrir una lección no cuenta como dominio."
                    : "There is no evidence for this concept yet. Opening a lesson does not count as mastery."}
                </p>
              )}

              {selected.concept.prerequisites.length > 0 ? (
                <div>
                  <p className="eyebrow" style={{ marginBottom: "0.4rem" }}>
                    {es ? "Requiere antes" : "Builds on"}
                  </p>
                  <div className="row" style={{ gap: "0.35rem" }}>
                    {selected.concept.prerequisites.map((id) => {
                      const prerequisite = byId.get(id);
                      return prerequisite ? (
                        <button
                          key={id}
                          type="button"
                          className="badge"
                          style={{ cursor: "pointer" }}
                          onClick={() => setSelectedId(id)}
                        >
                          {loc(prerequisite.concept.label)} · {STATE_LABEL[prerequisite.state][lang]}
                        </button>
                      ) : null;
                    })}
                  </div>
                </div>
              ) : (
                <p className="tiny muted">{es ? "No tiene prerrequisitos." : "No prerequisites."}</p>
              )}

              {selected.nextReviewAt ? (
                <p className="small muted">
                  {es ? "Próximo repaso: " : "Next review: "}
                  {selected.overdue ? es ? "ahora" : "now" : formatDue(selected.nextReviewAt)}
                </p>
              ) : null}

              <div className="stack" style={{ gap: "0.45rem" }}>
                {selected.availableHref ? (
                  <Link className="btn btn-primary btn-sm" href={selected.availableHref}>
                    {es ? "Abrir lección relacionada" : "Open linked lesson"} <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                ) : selected.availability === "locked" ? (
                  <p className="small muted">
                    {es
                      ? "La lección relacionada está bloqueada hasta completar el hito anterior."
                      : "The linked lesson is locked until you complete the earlier milestone."}
                  </p>
                ) : (
                  <p className="small muted">
                    {es
                      ? "Todavía no hay una actividad publicada para este concepto. No marcamos dominio sin evidencia."
                      : "There is no published activity for this concept yet. We do not mark mastery without evidence."}
                  </p>
                )}
                {selected.state === "needs_review" ? (
                  <Link className="btn btn-quiet btn-sm" href="/review">
                    {es ? "Repasar ahora" : "Review now"}
                  </Link>
                ) : null}
                {selected.availability === "unpublished" ? (
                  <Link className="btn btn-quiet btn-sm" href="/resources">
                    {es ? "Ver recursos gratuitos" : "See free resources"} <ExternalLink size={14} aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            </section>
          ) : (
            <section className="map-detail">
              <p className="small muted">{es ? "Elige un concepto para ver su evidencia." : "Choose a concept to see its evidence."}</p>
            </section>
          )}

          <section className="aside-card stack" style={{ gap: "0.5rem", marginTop: "1rem" }}>
            <div className="row" style={{ gap: "0.4rem" }}>
              <MapIcon size={16} aria-hidden="true" style={{ color: "var(--forest)" }} />
              <h2>{es ? "Cómo se calcula" : "How it is calculated"}</h2>
            </div>
            <p className="tiny muted">
              {es
                ? "Lección (máx. 35) + práctica validada (20) + explicación propia (10) + proyecto aplicado (20) + repaso espaciado (15)."
                : "Lesson (max 35) + validated practice (20) + own explanation (10) + applied project (20) + spaced review (15)."}
            </p>
            <p className="tiny muted">
              {es
                ? "Para «Demostrado» hace falta lección, práctica y repaso, y el repaso no debe estar vencido. Una sola respuesta nunca da 100%."
                : "“Demonstrated” needs lesson, practice and review evidence, and the review must not be overdue. One correct answer never gives 100%."}
            </p>
            <p className="tiny muted">
              {es
                ? "La revisión inicial solo sugiere dónde empezar. No añade puntos de dominio."
                : "The starting check only suggests where to begin. It adds no mastery points."}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
