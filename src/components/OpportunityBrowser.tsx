"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Bookmark, BookmarkCheck, ExternalLink, GraduationCap } from "lucide-react";
import type { OpportunityMatch } from "@/lib/opportunities";
import type { OpportunityCategory } from "@/content/opportunities";
import type { Lang } from "@/lib/i18n";

const CATEGORY_LABEL: Record<OpportunityCategory, { en: string; es: string }> = {
  scholarship: { en: "Scholarship", es: "Beca" },
  certification: { en: "Free certification", es: "Certificación gratuita" },
  internship: { en: "Internship", es: "Pasantía" },
  apprenticeship: { en: "Apprenticeship", es: "Aprendizaje profesional" },
  competition: { en: "Competition", es: "Competencia" },
  research: { en: "Research programme", es: "Programa de investigación" },
  mentorship: { en: "Mentorship", es: "Mentoría" },
  university_course: { en: "Free university course", es: "Curso universitario gratuito" },
  entrepreneurship: { en: "Youth entrepreneurship", es: "Emprendimiento juvenil" },
};

const LEVEL_LABEL: Record<string, { en: string; es: string }> = {
  secondary: { en: "Secondary school", es: "Secundaria" },
  undergraduate: { en: "Undergraduate", es: "Grado" },
  master: { en: "Master's", es: "Máster" },
  phd: { en: "PhD", es: "Doctorado" },
  research: { en: "Research", es: "Investigación" },
  any: { en: "Open to any level", es: "Abierto a cualquier nivel" },
};

export function OpportunityBrowser({
  lang,
  matches,
}: {
  lang: Lang;
  matches: OpportunityMatch[];
}) {
  const es = lang === "es";
  const [rows, setRows] = useState(matches);
  const [category, setCategory] = useState("all");
  const [level, setLevel] = useState("all");
  const [country, setCountry] = useState("all");
  const [savedOnly, setSavedOnly] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const categories = useMemo(
    () => [...new Set(rows.map((row) => row.category))],
    [rows],
  );
  const countries = useMemo(
    () => [...new Set(matches.map((row) => row.item.country[lang] ?? row.item.country.en))],
    [matches, lang],
  );
  const levelOptions = useMemo(
    () => [...new Set(matches.flatMap((row) => row.levels))],
    [matches],
  );

  const visible = rows.filter((row) => {
    if (category !== "all" && row.category !== category) return false;
    if (level !== "all" && !row.levels.includes(level)) return false;
    if (country !== "all" && (row.item.country[lang] ?? row.item.country.en) !== country) return false;
    if (savedOnly && !row.saved) return false;
    return true;
  });

  async function toggleSave(id: string) {
    const row = rows.find((item) => item.item.id === id);
    if (!row || busyId) return;
    const next = !row.saved;
    setError(null);
    setBusyId(id);
    // Update the interface at once, then undo if the server rejects the change.
    setRows((list) => list.map((item) => (item.item.id === id ? { ...item, saved: next } : item)));
    try {
      const response = await fetch("/api/opportunities/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opportunityId: id, save: next }),
      });
      if (!response.ok) throw new Error("failed");
    } catch {
      setRows((list) => list.map((item) => (item.item.id === id ? { ...item, saved: !next } : item)));
      setError(
        es
          ? "No se pudo guardar el cambio. Necesitas conexión para guardar oportunidades."
          : "Could not save the change. You need a connection to save opportunities.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="stack-lg">
      <section className="filter-bar" aria-label={es ? "Filtros de oportunidades" : "Opportunity filters"}>
        <div className="field">
          <label className="label" htmlFor="opp-category">{es ? "Categoría" : "Category"}</label>
          <select className="select" id="opp-category" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="all">{es ? "Todas" : "All"}</option>
            {categories.map((item) => (
              <option key={item} value={item}>{CATEGORY_LABEL[item][lang]}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor="opp-level">{es ? "Nivel educativo" : "Education level"}</label>
          <select className="select" id="opp-level" value={level} onChange={(event) => setLevel(event.target.value)}>
            <option value="all">{es ? "Todos" : "All"}</option>
            {levelOptions.map((item) => (
              <option key={item} value={item}>{LEVEL_LABEL[item]?.[lang] ?? item}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor="opp-country">{es ? "País o región" : "Country or region"}</label>
          <select className="select" id="opp-country" value={country} onChange={(event) => setCountry(event.target.value)}>
            <option value="all">{es ? "Todos" : "All"}</option>
            {countries.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>
        <label className="check-row" style={{ alignSelf: "end" }}>
          <input type="checkbox" checked={savedOnly} onChange={(event) => setSavedOnly(event.target.checked)} />
          <span>{es ? "Solo guardadas" : "Saved only"}</span>
        </label>
      </section>

      <p className="small muted" role="status">
        {es
          ? `${visible.length} de ${rows.length} registros verificados. La afinidad usa tu meta y tus rutas; no decide si cumples los requisitos.`
          : `${visible.length} of ${rows.length} verified records. Match uses your goal and paths; it does not decide whether you meet the requirements.`}
      </p>

      {error ? <p className="banner banner-danger" role="alert">{error}</p> : null}

      {visible.length === 0 ? (
        <section className="plate">
          <div className="plate-body stack">
            <h2 style={{ fontSize: "1.25rem" }}>{es ? "No hay oportunidades con estos filtros." : "No opportunities match these filters."}</h2>
            <p className="small muted">
              {savedOnly
                ? es ? "Todavía no has guardado oportunidades. Quita el filtro para ver todos los registros verificados." : "You have not saved any opportunities yet. Remove the filter to see every verified record."
                : es ? "Prueba con otra categoría, nivel o país. Solo mostramos registros con fuente oficial verificada." : "Try another category, level or country. We only show records with a verified official source."}
            </p>
            <div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setCategory("all");
                  setLevel("all");
                  setCountry("all");
                  setSavedOnly(false);
                }}
              >
                {es ? "Limpiar filtros" : "Clear filters"}
              </button>
            </div>
          </div>
        </section>
      ) : (
        <div className="opportunity-list">
          {visible.map((match) => (
            <article className="opportunity-card" key={match.item.id}>
              <div className="row-between" style={{ alignItems: "flex-start", gap: "1rem" }}>
                <div className="row" style={{ gap: "0.55rem", alignItems: "center", flexWrap: "wrap" }}>
                  <GraduationCap size={20} aria-hidden="true" style={{ color: "var(--forest)" }} />
                  <h2 style={{ fontSize: "1.35rem" }}>{match.item.name}</h2>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-quiet"
                  onClick={async () => await toggleSave(match.item.id)}
                  disabled={busyId === match.item.id}
                  aria-pressed={match.saved}
                >
                  {match.saved ? <BookmarkCheck size={15} aria-hidden="true" /> : <Bookmark size={15} aria-hidden="true" />}
                  {match.saved ? es ? "Guardada" : "Saved" : es ? "Guardar" : "Save"}
                </button>
              </div>
              <p className="small muted" style={{ marginTop: "0.35rem" }}>
                {match.item.organization} · {match.item.country[lang] ?? match.item.country.en} · {CATEGORY_LABEL[match.category][lang]}
              </p>
              <div className="row" style={{ gap: "0.4rem", marginTop: "0.6rem", flexWrap: "wrap" }}>
                <span className="badge">{match.item.type[lang] ?? match.item.type.en}</span>
                {match.levels.map((item) => (
                  <span className="badge" key={item}>{LEVEL_LABEL[item]?.[lang] ?? item}</span>
                ))}
                <span className="badge badge-ok">
                  {es ? "Afinidad" : "Match"} {match.score}%
                </span>
              </div>

              <div className="match-box" style={{ marginTop: "0.8rem" }}>
                {match.reasons.map((reason, index) => (
                  <p className="small" key={index}>{es ? reason.es : reason.en}</p>
                ))}
              </div>

              <dl className="opportunity-dl">
                <div>
                  <dt>{es ? "Elegibilidad" : "Eligibility"}</dt>
                  <dd>{match.item.eligibility[lang] ?? match.item.eligibility.en}</dd>
                </div>
                <div>
                  <dt>{es ? "Requisitos" : "Requirements"}</dt>
                  <dd>{match.item.requirements[lang] ?? match.item.requirements.en}</dd>
                </div>
                <div>
                  <dt>{es ? "Fecha límite" : "Deadline"}</dt>
                  <dd>{match.item.deadline[lang] ?? match.item.deadline.en}</dd>
                </div>
                <div>
                  <dt>{es ? "Cobertura económica" : "Financial coverage"}</dt>
                  <dd>{match.item.coverage[lang] ?? match.item.coverage.en}</dd>
                </div>
                <div>
                  <dt>{es ? "Última verificación" : "Last verified"}</dt>
                  <dd>{match.item.verified}</dd>
                </div>
              </dl>

              {match.cautions.length > 0 ? (
                <details style={{ marginTop: "0.5rem" }}>
                  <summary className="small">{es ? "Qué debes confirmar" : "What to confirm"}</summary>
                  <ul className="small muted" style={{ paddingLeft: "1.1rem", marginTop: "0.4rem", display: "grid", gap: "0.3rem" }}>
                    {match.cautions.map((caution, index) => (
                      <li key={index}>{es ? caution.es : caution.en}</li>
                    ))}
                  </ul>
                </details>
              ) : null}

              <div className="row-between" style={{ marginTop: "0.8rem", flexWrap: "wrap", gap: "0.6rem" }}>
                <div className="row" style={{ gap: "0.5rem", flexWrap: "wrap" }}>
                  <Link className="btn btn-primary" href={`/opportunities/${match.item.id}`}>
                    {es ? "Ver detalles" : "View details"}
                  </Link>
                  <a className="btn btn-quiet" href={match.item.url} target="_blank" rel="noopener noreferrer">
                    {es ? "Sitio oficial" : "Official page"} <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
                <span className="tiny muted">
                  {es ? "Fuente externa verificada" : "Verified external source"}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
