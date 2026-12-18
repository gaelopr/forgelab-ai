"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { OpportunityOverride, OpportunityRecordRow } from "@/lib/admin-store";
import type { OpportunityCategory } from "@/content/opportunities";
import type { Lang } from "@/lib/i18n";

function dateLabel(value: number | null | undefined) {
  return value ? new Date(value).toISOString().slice(0, 10) : "—";
}

export interface StaticOpportunityRow {
  id: string;
  name: string;
  organization: string;
  url: string;
  verified: string;
  deadlineEn: string;
  deadlineEs: string;
  category: OpportunityCategory;
}

const CATEGORY_LABEL: Record<string, string> = {
  scholarship: "Scholarship",
  certification: "Free certification",
  internship: "Internship",
  apprenticeship: "Apprenticeship",
  competition: "Competition",
  research: "Research programme",
  mentorship: "Mentorship",
  university_course: "University course",
  entrepreneurship: "Entrepreneurship",
};

function StatusMessage({ message }: { message: string | null }) {
  if (!message) return null;
  return <p className="tiny muted" role="status">{message}</p>;
}

function OverrideCard({
  item,
  override,
  lang,
}: {
  item: StaticOpportunityRow;
  override?: OpportunityOverride;
  lang: Lang;
}) {
  const es = lang === "es";
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage(null);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/admin/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "override",
          opportunityId: item.id,
          status: form.get("status"),
          deadlineEn: form.get("deadlineEn"),
          deadlineEs: form.get("deadlineEs"),
          deadlineIso: form.get("deadlineIso"),
          notes: form.get("notes"),
          verifyNow: form.get("verifyNow") === "on",
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setMessage(data.error ?? (es ? "No se pudo guardar." : "Could not save."));
        return;
      }
      setMessage(es ? "Registro actualizado." : "Record updated.");
      router.refresh();
    } catch {
      setMessage(es ? "Sin conexión." : "No connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="plate">
      <div className="plate-body stack" style={{ gap: "0.7rem" }}>
        <div className="row" style={{ gap: "0.4rem", flexWrap: "wrap" }}>
          <span className={`badge ${(override?.status ?? "verified") === "verified" ? "badge-ok" : "badge-warn"}`}>
            {override?.status ?? "verified"}
          </span>
          <span className="badge">{CATEGORY_LABEL[item.category] ?? item.category}</span>
          <span className="tiny muted">
            {es ? "Verificado:" : "Verified:"} {dateLabel(override?.last_verified_at ?? null)} · {es ? "archivo:" : "record:"} {item.verified}
          </span>
        </div>
        <div>
          <h3 style={{ fontSize: "1.15rem" }}>{item.name}</h3>
          <p className="small muted">{item.organization}</p>
          <a className="small" href={item.url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--forest)", wordBreak: "break-word" }}>
            {item.url}
          </a>
        </div>
        <form className="stack" style={{ gap: "0.6rem" }} onSubmit={submit}>
          <div className="filter-bar">
            <div className="field">
              <label className="label" htmlFor={`opp-status-${item.id}`}>{es ? "Estado" : "Status"}</label>
              <select className="select" id={`opp-status-${item.id}`} name="status" defaultValue={override?.status ?? "verified"}>
                <option value="verified">{es ? "Verificado · visible" : "Verified · shown"}</option>
                <option value="unverified">{es ? "Sin verificar · oculto" : "Unverified · hidden"}</option>
                <option value="archived">{es ? "Archivado · oculto" : "Archived · hidden"}</option>
              </select>
            </div>
            <div className="field">
              <label className="label" htmlFor={`opp-iso-${item.id}`}>{es ? "Fecha límite (ISO)" : "Deadline (ISO date)"}</label>
              <input className="input" id={`opp-iso-${item.id}`} name="deadlineIso" type="date" defaultValue={override?.deadline_iso ?? ""} />
            </div>
            <div className="field">
              <label className="label" htmlFor={`opp-en-${item.id}`}>{es ? "Texto límite (EN)" : "Deadline text (EN)"}</label>
              <input className="input" id={`opp-en-${item.id}`} name="deadlineEn" defaultValue={override?.deadline_override_en ?? ""} placeholder={item.deadlineEn} maxLength={300} />
            </div>
            <div className="field">
              <label className="label" htmlFor={`opp-es-${item.id}`}>{es ? "Texto límite (ES)" : "Deadline text (ES)"}</label>
              <input className="input" id={`opp-es-${item.id}`} name="deadlineEs" defaultValue={override?.deadline_override_es ?? ""} placeholder={item.deadlineEs} maxLength={300} />
            </div>
          </div>
          <div className="field">
            <label className="label" htmlFor={`opp-notes-${item.id}`}>{es ? "Notas de revisión" : "Review notes"}</label>
            <input className="input" id={`opp-notes-${item.id}`} name="notes" defaultValue={override?.review_notes ?? ""} maxLength={1000} placeholder={es ? "Fuente revisada, cambios o motivo de archivo" : "Source checked, changes or archive reason"} />
          </div>
          <label className="small" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", minHeight: "44px" }}>
            <input type="checkbox" name="verifyNow" /> {es ? "Revisé la fuente oficial hoy" : "I checked the official source today"}
          </label>
          <div className="row">
            <button className="btn btn-sm btn-primary" type="submit" disabled={busy}>
              {busy ? (es ? "Guardando…" : "Saving…") : es ? "Guardar revisión" : "Save review"}
            </button>
            <StatusMessage message={message} />
          </div>
        </form>
      </div>
    </article>
  );
}

function RecordForm({
  record,
  lang,
  onDone,
}: {
  record?: OpportunityRecordRow;
  lang: Lang;
  onDone?: () => void;
}) {
  const es = lang === "es";
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const meta = (() => {
    try {
      return JSON.parse(record?.meta_json ?? "{}") as { interests?: string[]; levels?: string[]; ageMin?: number | null; ageMax?: number | null };
    } catch {
      return {};
    }
  })();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage(null);
    const form = new FormData(event.currentTarget);
    const levels = form.getAll("levels").map(String);
    try {
      const response = await fetch("/api/admin/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_record",
          id: form.get("id"),
          name: form.get("name"),
          organization: form.get("organization"),
          url: form.get("url"),
          category: form.get("category"),
          status: form.get("status"),
          verifyNow: form.get("verifyNow") === "on",
          countryEn: form.get("countryEn"),
          countryEs: form.get("countryEs"),
          typeEn: form.get("typeEn"),
          typeEs: form.get("typeEs"),
          eligibilityEn: form.get("eligibilityEn"),
          eligibilityEs: form.get("eligibilityEs"),
          requirementsEn: form.get("requirementsEn"),
          requirementsEs: form.get("requirementsEs"),
          deadlineEn: form.get("deadlineEn"),
          deadlineEs: form.get("deadlineEs"),
          deadlineIso: form.get("deadlineIso"),
          coverageEn: form.get("coverageEn"),
          coverageEs: form.get("coverageEs"),
          interests: String(form.get("interests") ?? ""),
          levels,
          ageMin: form.get("ageMin") || null,
          ageMax: form.get("ageMax") || null,
          coverageType: form.get("coverageType"),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setMessage(data.error ?? (es ? "No se pudo guardar." : "Could not save."));
        return;
      }
      setMessage(es ? "Registro guardado." : "Record saved.");
      router.refresh();
      onDone?.();
    } catch {
      setMessage(es ? "Sin conexión." : "No connection.");
    } finally {
      setBusy(false);
    }
  }

  const field = (
    name: string,
    label: string,
    defaultValue: string | null | undefined,
    opts?: { required?: boolean; type?: string; maxLength?: number; placeholder?: string },
  ) => (
    <div className="field">
      <label className="label" htmlFor={`rec-${record?.id ?? "new"}-${name}`}>{label}</label>
      <input
        className="input"
        id={`rec-${record?.id ?? "new"}-${name}`}
        name={name}
        type={opts?.type ?? "text"}
        required={opts?.required}
        maxLength={opts?.maxLength ?? 1000}
        placeholder={opts?.placeholder}
        defaultValue={defaultValue ?? ""}
      />
    </div>
  );

  return (
    <form className="stack" style={{ gap: "0.7rem" }} onSubmit={submit}>
      <input type="hidden" name="id" value={record?.id ?? ""} />
      <div className="filter-bar">
        {field("name", es ? "Título oficial" : "Official title", record?.name, { required: true, maxLength: 160 })}
        {field("organization", es ? "Organización" : "Organization", record?.organization, { required: true, maxLength: 160 })}
        {field("url", es ? "URL oficial (https)" : "Official URL (https)", record?.url, { required: true, type: "url", maxLength: 500, placeholder: "https://" })}
        <div className="field">
          <label className="label" htmlFor={`rec-${record?.id ?? "new"}-category`}>{es ? "Categoría" : "Category"}</label>
          <select className="select" id={`rec-${record?.id ?? "new"}-category`} name="category" defaultValue={record?.category ?? "scholarship"}>
            {Object.entries(CATEGORY_LABEL).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor={`rec-${record?.id ?? "new"}-status`}>{es ? "Estado" : "Status"}</label>
          <select className="select" id={`rec-${record?.id ?? "new"}-status`} name="status" defaultValue={record?.status ?? "unverified"}>
            <option value="unverified">{es ? "Sin verificar" : "Unverified"}</option>
            <option value="verified">{es ? "Verificado" : "Verified"}</option>
            <option value="archived">{es ? "Archivado" : "Archived"}</option>
          </select>
        </div>
      </div>
      <div className="filter-bar">
        {field("countryEn", "Country / region (EN)", record?.country_en, { required: true, maxLength: 120 })}
        {field("countryEs", "País / región (ES)", record?.country_es, { required: true, maxLength: 120 })}
        {field("typeEn", "Type (EN)", record?.type_en, { maxLength: 80 })}
        {field("typeEs", "Tipo (ES)", record?.type_es, { maxLength: 80 })}
      </div>
      <div className="split">
        <div className="field">
          <label className="label" htmlFor={`rec-${record?.id ?? "new"}-eligEn`}>Eligibility (EN)</label>
          <textarea className="textarea" id={`rec-${record?.id ?? "new"}-eligEn`} name="eligibilityEn" rows={3} required maxLength={1000} defaultValue={record?.eligibility_en ?? ""} />
        </div>
        <div className="field">
          <label className="label" htmlFor={`rec-${record?.id ?? "new"}-eligEs`}>Elegibilidad (ES)</label>
          <textarea className="textarea" id={`rec-${record?.id ?? "new"}-eligEs`} name="eligibilityEs" rows={3} required maxLength={1000} defaultValue={record?.eligibility_es ?? ""} />
        </div>
        <div className="field">
          <label className="label" htmlFor={`rec-${record?.id ?? "new"}-reqEn`}>Requirements (EN)</label>
          <textarea className="textarea" id={`rec-${record?.id ?? "new"}-reqEn`} name="requirementsEn" rows={3} required maxLength={1000} defaultValue={record?.requirements_en ?? ""} />
        </div>
        <div className="field">
          <label className="label" htmlFor={`rec-${record?.id ?? "new"}-reqEs`}>Requisitos (ES)</label>
          <textarea className="textarea" id={`rec-${record?.id ?? "new"}-reqEs`} name="requirementsEs" rows={3} required maxLength={1000} defaultValue={record?.requirements_es ?? ""} />
        </div>
      </div>
      <div className="filter-bar">
        {field("deadlineEn", "Deadline (EN)", record?.deadline_en, { required: true, maxLength: 500 })}
        {field("deadlineEs", "Fecha límite (ES)", record?.deadline_es, { required: true, maxLength: 500 })}
        {field("deadlineIso", es ? "Fecha límite (ISO)" : "Deadline (ISO date)", record?.deadline_iso, { type: "date" })}
      </div>
      <div className="filter-bar">
        {field("coverageEn", "Coverage / funding (EN)", record?.coverage_en, { required: true, maxLength: 1000 })}
        {field("coverageEs", "Cobertura / financiamiento (ES)", record?.coverage_es, { required: true, maxLength: 1000 })}
        {field("interests", es ? "Intereses (separados por coma)" : "Interests (comma separated)", (meta.interests ?? []).join(", "), { placeholder: "study, technology, research" })}
        <div className="field">
          <label className="label" htmlFor={`rec-${record?.id ?? "new"}-coverageType`}>{es ? "Tipo de cobertura" : "Coverage type"}</label>
          <select className="select" id={`rec-${record?.id ?? "new"}-coverageType`} name="coverageType" defaultValue="varies">
            <option value="full">full</option>
            <option value="partial">partial</option>
            <option value="varies">varies</option>
          </select>
        </div>
      </div>
      <div className="filter-bar">
        {field("ageMin", es ? "Edad mínima (opcional)" : "Minimum age (optional)", meta.ageMin != null ? String(meta.ageMin) : null, { type: "number" })}
        {field("ageMax", es ? "Edad máxima (opcional)" : "Maximum age (optional)", meta.ageMax != null ? String(meta.ageMax) : null, { type: "number" })}
      </div>
      <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="label">{es ? "Nivel educativo indicado en la fuente" : "Education level stated in the source"}</legend>
        <div className="row" style={{ flexWrap: "wrap", gap: "0.8rem" }}>
          {["secondary", "undergraduate", "master", "phd", "research", "any"].map((level) => (
            <label key={level} className="small" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", minHeight: "44px" }}>
              <input type="checkbox" name="levels" value={level} defaultChecked={(meta.levels ?? []).includes(level)} /> {level}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="small" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", minHeight: "44px" }}>
        <input type="checkbox" name="verifyNow" /> {es ? "Revisé la fuente oficial hoy" : "I checked the official source today"}
      </label>
      <p className="tiny muted">
        {es
          ? "Solo los registros verificados con URL oficial se muestran a estudiantes. Un registro sin verificar queda separado. Las fechas pasadas se ocultan automáticamente."
          : "Only verified records with an official URL are shown to learners. Unverified records stay separate. Past ISO deadlines are hidden automatically."}
      </p>
      <div className="row">
        <button className="btn btn-sm btn-primary" type="submit" disabled={busy}>
          {busy ? (es ? "Guardando…" : "Saving…") : record ? (es ? "Guardar cambios" : "Save changes") : es ? "Añadir registro" : "Add record"}
        </button>
        <StatusMessage message={message} />
      </div>
    </form>
  );
}

function RecordActions({ record, lang }: { record: OpportunityRecordRow; lang: Lang }) {
  const es = lang === "es";
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function act(action: string, status?: string) {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id: record.id, status, verifyNow: action === "set_record_status" && status === "verified" }),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setMessage(data.error ?? (es ? "No se pudo actualizar." : "Could not update."));
        return;
      }
      router.refresh();
    } catch {
      setMessage(es ? "Sin conexión." : "No connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="row" style={{ flexWrap: "wrap", gap: "0.4rem" }}>
      {record.status !== "verified" ? (
        <button className="btn btn-sm btn-primary" type="button" onClick={async () => await act("set_record_status", "verified")} disabled={busy}>
          {es ? "Verificar ahora" : "Verify now"}
        </button>
      ) : null}
      {record.status !== "archived" ? (
        <button className="btn btn-sm btn-quiet" type="button" onClick={async () => await act("archive_record")} disabled={busy}>
          {es ? "Archivar" : "Archive"}
        </button>
      ) : null}
      <StatusMessage message={message} />
    </div>
  );
}

export function AdminOpportunities({
  staticItems,
  overrides,
  records,
  lang,
}: {
  staticItems: StaticOpportunityRow[];
  overrides: OpportunityOverride[];
  records: OpportunityRecordRow[];
  lang: Lang;
}) {
  const es = lang === "es";
  const overrideMap = new Map(overrides.map((row) => [row.opportunity_id, row]));
  return (
    <div className="stack-lg">
      <p className="small muted" style={{ maxWidth: "66ch" }}>
        {es
          ? "Los registros base viven en el código y se verificaron el 16 de diciembre de 2026. Aquí puedes revisar la fuente, actualizar la fecha límite, archivar o añadir registros nuevos. No inventes fechas ni requisitos: copia lo que diga la página oficial."
          : "Base records live in code and were verified on December 16, 2026. Here you can check the source, update the deadline, archive records or add new records. Do not invent dates or requirements: copy what the official page says."}
      </p>

      <section>
        <div className="section-head">
          <h2>{es ? "Registros base" : "Base records"}</h2>
          <span className="badge">{staticItems.length}</span>
        </div>
        <div className="stack">
          {staticItems.map((item) => (
            <OverrideCard key={item.id} item={item} override={overrideMap.get(item.id)} lang={lang} />
          ))}
        </div>
      </section>

      <section>
        <div className="section-head">
          <div>
            <p className="eyebrow">{es ? "Añadir" : "Add"}</p>
            <h2>{es ? "Nuevo registro de oportunidad" : "New opportunity record"}</h2>
          </div>
        </div>
        <div className="plate">
          <div className="plate-body">
            <RecordForm lang={lang} />
          </div>
        </div>
      </section>

      <section>
        <div className="section-head">
          <div>
            <p className="eyebrow">{es ? "Gestionados" : "Managed"}</p>
            <h2>{es ? "Registros añadidos por administración" : "Records added by administrators"}</h2>
          </div>
          <span className="badge">{records.length}</span>
        </div>
        {records.length === 0 ? (
          <p className="small muted">{es ? "Aún no hay registros añadidos." : "No added records yet."}</p>
        ) : (
          <div className="stack">
            {records.map((record) => (
              <article className="plate" key={record.id}>
                <div className="plate-body stack" style={{ gap: "0.6rem" }}>
                  <div className="row" style={{ gap: "0.4rem", flexWrap: "wrap" }}>
                    <span className={`badge ${record.status === "verified" ? "badge-ok" : "badge-warn"}`}>{record.status}</span>
                    <span className="badge">{record.category}</span>
                    <span className="tiny muted">{es ? "Verificado:" : "Verified:"} {dateLabel(record.verified_at)}</span>
                  </div>
                  <h3 style={{ fontSize: "1.15rem" }}>{record.name}</h3>
                  <p className="small muted">{record.organization} · <a href={record.url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--forest)" }}>{record.url}</a></p>
                  <RecordActions record={record} lang={lang} />
                  <details>
                    <summary className="small" style={{ cursor: "pointer", padding: "0.5rem 0", minHeight: "44px" }}>{es ? "Editar registro" : "Edit record"}</summary>
                    <div style={{ marginTop: "0.8rem" }}>
                      <RecordForm record={record} lang={lang} />
                    </div>
                  </details>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
