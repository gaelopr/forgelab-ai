"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { LearningPathCard } from "./LearningPathCard";
import { EnrollButton } from "@/components/EnrollButton";
import type { Lang } from "@/lib/i18n";

export interface LibraryPath {
  id: string;
  title: string;
  domain: string;
  domainLabel: string;
  tagline: string;
  level: string;
  hours: number;
  skills: string[];
  project: string;
  offline: boolean;
  short: boolean;
  beginner: boolean;
  enrolled: boolean;
  percent: number;
  nextTitle: string | null;
  nextMinutes: number | null;
}

export interface PlannedItem {
  domain: string;
  domainLabel: string;
  title: string;
  tagline: string;
}

export function LearningLibrary({
  lang,
  items,
  planned,
}: {
  lang: Lang;
  items: LibraryPath[];
  planned: PlannedItem[];
}) {
  const es = lang === "es";
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [level, setLevel] = useState("all");
  const [shortOnly, setShortOnly] = useState(false);
  const [offlineOnly, setOfflineOnly] = useState(false);
  const [beginnerOnly, setBeginnerOnly] = useState(false);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) map.set(item.domain, item.domainLabel);
    return [...map.entries()];
  }, [items]);

  const levels = useMemo(() => [...new Set(items.map((item) => item.level))], [items]);

  const filtered = items.filter((item) => {
    const haystack = [item.title, item.tagline, item.domainLabel, item.level, item.project, ...item.skills]
      .join(" ")
      .toLowerCase();
    if (query.trim() && !haystack.includes(query.trim().toLowerCase())) return false;
    if (category !== "all" && item.domain !== category) return false;
    if (level !== "all" && item.level !== level) return false;
    if (shortOnly && !item.short) return false;
    if (offlineOnly && !item.offline) return false;
    if (beginnerOnly && !item.beginner) return false;
    return true;
  });

  const labels = {
    start: es ? "Ver ruta" : "View path",
    enrolled: es ? "Continuar" : "Continue",
    available: es ? "Disponible" : "Available",
    inDevelopment: es ? "En desarrollo" : "In development",
    skills: es ? "Habilidades" : "Skills",
    offline: es ? "Sin conexión" : "Offline",
    next: es ? "Siguiente" : "Next",
  };

  const clear = () => {
    setQuery("");
    setCategory("all");
    setLevel("all");
    setShortOnly(false);
    setOfflineOnly(false);
    setBeginnerOnly(false);
  };

  return (
    <div>
      <div className="library-toolbar">
        <label className="search-field">
          <span className="sr-only">{es ? "Buscar rutas" : "Search paths"}</span>
          <Search size={18} aria-hidden="true" />
          <input
            className="input"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={es ? "Busca una materia, habilidad o proyecto" : "Search a subject, skill or project"}
          />
        </label>

        <div className="filter-row">
          <p className="filter-label">{es ? "Materia" : "Subject"}</p>
          <div className="filter-chips" role="group" aria-label={es ? "Filtrar por materia" : "Filter by subject"}>
            <button type="button" className="filter-chip" aria-pressed={category === "all"} onClick={() => setCategory("all")}>
              {es ? "Todas" : "All"}
            </button>
            {categories.map(([domain, label]) => (
              <button
                key={domain}
                type="button"
                className="filter-chip"
                aria-pressed={category === domain}
                onClick={() => setCategory(domain)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-row">
          <p className="filter-label">{es ? "Nivel" : "Level"}</p>
          <div className="filter-chips" role="group" aria-label={es ? "Filtrar por nivel" : "Filter by level"}>
            <button type="button" className="filter-chip" aria-pressed={level === "all"} onClick={() => setLevel("all")}>
              {es ? "Todos" : "All levels"}
            </button>
            {levels.map((item) => (
              <button key={item} type="button" className="filter-chip" aria-pressed={level === item} onClick={() => setLevel(item)}>
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-row">
          <p className="filter-label">{es ? "Necesidades" : "Needs"}</p>
          <div className="filter-chips" role="group" aria-label={es ? "Filtrar por necesidades" : "Filter by needs"}>
            <button type="button" className="filter-chip" aria-pressed={beginnerOnly} onClick={() => setBeginnerOnly((v) => !v)}>
              {es ? "Sin experiencia previa" : "No previous experience"}
            </button>
            <button type="button" className="filter-chip" aria-pressed={shortOnly} onClick={() => setShortOnly((v) => !v)}>
              {es ? "Sesiones cortas" : "Short sessions"}
            </button>
            <button type="button" className="filter-chip" aria-pressed={offlineOnly} onClick={() => setOfflineOnly((v) => !v)}>
              {es ? "Disponible sin conexión" : "Offline available"}
            </button>
          </div>
        </div>
      </div>

      <div className="row-between" style={{ marginBottom: "0.9rem" }}>
        <p className="small muted" role="status">
          {filtered.length} {es ? (filtered.length === 1 ? "ruta" : "rutas") : filtered.length === 1 ? "path" : "paths"}
        </p>
        {query || category !== "all" || level !== "all" || shortOnly || offlineOnly || beginnerOnly ? (
          <button type="button" className="btn btn-sm btn-quiet" onClick={clear}>
            {es ? "Limpiar filtros" : "Clear filters"}
          </button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <div className="plate">
          <div className="plate-body stack">
            <h2 style={{ fontSize: "1.3rem" }}>
              {es ? "No encontramos una ruta con esos filtros." : "We found no path with those filters."}
            </h2>
            <p className="small muted">
              {es
                ? "Prueba con una palabra más corta o limpia los filtros."
                : "Try a shorter word or clear the filters."}
            </p>
            <button type="button" className="btn btn-primary" onClick={clear} style={{ justifySelf: "start" }}>
              {es ? "Limpiar filtros" : "Clear filters"}
            </button>
          </div>
        </div>
      ) : (
        <div className="library-grid">
          {filtered.map((item) => (
            <LearningPathCard
              key={item.id}
              href={`/paths/${item.id}`}
              ctaHref={item.enrolled && item.nextMinutes ? `/paths/${item.id}` : `/paths/${item.id}`}
              title={item.title}
              category={item.domainLabel}
              description={item.tagline}
              level={item.level}
              hours={item.hours}
              skills={item.skills}
              project={item.project}
              offline={item.offline}
              enrolled={item.enrolled}
              progressPercent={item.percent}
              nextTitle={item.nextTitle}
              nextMinutes={item.nextMinutes}
              labels={labels}
              action={
                <EnrollButton
                  pathId={item.id}
                  enrolled={item.enrolled}
                  lang={lang}
                  context={item.title}
                  label={item.enrolled ? undefined : es ? "Empezar" : "Start"}
                />
              }
            />
          ))}
        </div>
      )}

      {planned.length > 0 ? (
        <section style={{ marginTop: "2.4rem" }} aria-labelledby="upcoming-heading">
          <div className="section-head">
            <div>
              <p className="eyebrow">{es ? "En desarrollo" : "In development"}</p>
              <h2 id="upcoming-heading">{es ? "Lo que viene después" : "What comes next"}</h2>
            </div>
          </div>
          <p className="small muted" style={{ maxWidth: "60ch", marginBottom: "0.9rem" }}>
            {es
              ? "Estas rutas no están abiertas todavía. Publicamos una ruta solo cuando cada hito está completo."
              : "These paths are not open yet. We publish a path only when every milestone is complete."}
          </p>
          <div className="upcoming-list">
            {planned.map((item) => (
              <div className="upcoming-item" key={item.domain}>
                <span className="badge" style={{ marginBottom: "0.4rem" }}>
                  {item.domainLabel}
                </span>
                <strong>{item.title}</strong>
                <span>{item.tagline}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
