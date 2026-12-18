"use client";

import { useMemo, useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import type { ResourceFormat, ResourceItem } from "@/content/resources";
import type { Lang } from "@/lib/i18n";

const FORMAT_LABELS: Record<ResourceFormat, { en: string; es: string }> = {
  textbook: { en: "Open textbook", es: "Libro abierto" },
  video: { en: "Video lessons", es: "Lecciones en video" },
  practice: { en: "Interactive practice", es: "Práctica interactiva" },
  book: { en: "Public-domain book", es: "Libro de dominio público" },
  course: { en: "Free course", es: "Curso gratuito" },
  info: { en: "Opportunity information", es: "Información de oportunidades" },
};

export function ResourceVault({ lang, items }: { lang: Lang; items: ResourceItem[] }) {
  const es = lang === "es";
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState("all");
  const [format, setFormat] = useState("all");
  const [language, setLanguage] = useState("all");
  const [offlineOnly, setOfflineOnly] = useState(false);

  const subjects = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) map.set(item.subject.en, item.subject[lang]);
    return [...map.entries()];
  }, [items, lang]);

  const filtered = items.filter((item) => {
    const haystack = [
      item.title,
      item.source,
      item.description.en,
      item.description.es,
      item.subject.en,
      item.subject.es,
    ]
      .join(" ")
      .toLowerCase();
    if (query.trim() && !haystack.includes(query.trim().toLowerCase())) return false;
    if (subject !== "all" && item.subject.en !== subject) return false;
    if (format !== "all" && item.format !== format) return false;
    if (language !== "all" && item.languageKey !== language) return false;
    if (offlineOnly && !item.downloadable) return false;
    return true;
  });

  const clear = () => {
    setQuery("");
    setSubject("all");
    setFormat("all");
    setLanguage("all");
    setOfflineOnly(false);
  };

  return (
    <div>
      <div className="library-toolbar">
        <label className="search-field">
          <span className="sr-only">{es ? "Buscar recursos" : "Search resources"}</span>
          <Search size={18} aria-hidden="true" />
          <input
            className="input"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={es ? "Busca un tema, fuente o formato" : "Search a subject, source or format"}
          />
        </label>
        <div className="three-col">
          <div className="field">
            <label className="label" htmlFor="resource-subject">{es ? "Materia" : "Subject"}</label>
            <select className="select" id="resource-subject" value={subject} onChange={(event) => setSubject(event.target.value)}>
              <option value="all">{es ? "Todas las materias" : "All subjects"}</option>
              {subjects.map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="resource-format">{es ? "Formato" : "Format"}</label>
            <select className="select" id="resource-format" value={format} onChange={(event) => setFormat(event.target.value)}>
              <option value="all">{es ? "Todos los formatos" : "All formats"}</option>
              {(Object.keys(FORMAT_LABELS) as ResourceFormat[]).map((key) => (
                <option key={key} value={key}>{FORMAT_LABELS[key][lang]}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="resource-language">{es ? "Idioma" : "Language"}</label>
            <select className="select" id="resource-language" value={language} onChange={(event) => setLanguage(event.target.value)}>
              <option value="all">{es ? "Todos los idiomas" : "All languages"}</option>
              <option value="en">English</option>
              <option value="es">Español</option>
              <option value="multi">{es ? "Varios idiomas" : "Multiple languages"}</option>
            </select>
          </div>
        </div>
        <div className="filter-row">
          <div className="filter-chips" role="group" aria-label={es ? "Filtrar por descarga" : "Filter by download"}>
            <button type="button" className="filter-chip" aria-pressed={offlineOnly} onClick={() => setOfflineOnly((value) => !value)}>
              {es ? "Descarga disponible" : "Download available"}
            </button>
          </div>
        </div>
      </div>

      <div className="row-between" style={{ marginBottom: "0.9rem" }}>
        <p className="small muted" role="status">
          {filtered.length} {es ? (filtered.length === 1 ? "recurso" : "recursos") : filtered.length === 1 ? "resource" : "resources"}
        </p>
        {query || subject !== "all" || format !== "all" || language !== "all" || offlineOnly ? (
          <button type="button" className="btn btn-sm btn-quiet" onClick={clear}>
            {es ? "Limpiar filtros" : "Clear filters"}
          </button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <div className="plate">
          <div className="plate-body stack">
            <h2 style={{ fontSize: "1.3rem" }}>
              {es ? "No encontramos recursos con esos filtros." : "We found no resources with those filters."}
            </h2>
            <p className="small muted">
              {es ? "Prueba con menos filtros o busca otra palabra." : "Try fewer filters or search another word."}
            </p>
            <button type="button" className="btn btn-primary" onClick={clear} style={{ justifySelf: "start" }}>
              {es ? "Limpiar filtros" : "Clear filters"}
            </button>
          </div>
        </div>
      ) : (
        <div className="resource-grid">
          {filtered.map((item) => (
            <article className="resource-card" key={item.id}>
              <div className="row" style={{ gap: "0.4rem", flexWrap: "wrap" }}>
                <span className="badge badge-ok">{es ? "Gratuito" : "Free"}</span>
                <span className="badge">{FORMAT_LABELS[item.format][lang]}</span>
                {item.downloadable ? <span className="badge badge-warm">{es ? "Descargable" : "Downloadable"}</span> : null}
              </div>
              <h2 style={{ fontSize: "1.2rem" }}>{item.title}</h2>
              <p className="small muted">{item.description[lang]}</p>
              <dl className="meta-list">
                <div>
                  <dt>{es ? "Materia" : "Subject"}</dt>
                  <dd>{item.subject[lang]}</dd>
                </div>
                <div>
                  <dt>{es ? "Nivel" : "Level"}</dt>
                  <dd>{item.level[lang]}</dd>
                </div>
                <div>
                  <dt>{es ? "Idioma" : "Language"}</dt>
                  <dd>{item.languages[lang]}</dd>
                </div>
                <div>
                  <dt>{es ? "Descarga" : "Download"}</dt>
                  <dd>{item.downloadNote[lang]}</dd>
                </div>
                <div>
                  <dt>{es ? "Fuente" : "Source"}</dt>
                  <dd>{item.source}</dd>
                </div>
              </dl>
              <div className="row-between" style={{ marginTop: "auto", flexWrap: "wrap", gap: "0.5rem" }}>
                <a className="btn btn-sm btn-primary" href={item.url} target="_blank" rel="noopener noreferrer">
                  {es ? "Abrir recurso oficial" : "Open official resource"} <ExternalLink size={14} aria-hidden="true" />
                </a>
                <span className="tiny muted">
                  {es ? "Verificado" : "Verified"}: {item.verified}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
