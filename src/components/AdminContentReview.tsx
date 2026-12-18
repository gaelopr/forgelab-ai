"use client";

import { useState } from "react";
import type { ContentReviewRow, ReviewStatus } from "@/lib/admin-store";
import type { Lang } from "@/lib/i18n";

const STATUS_LABEL: Record<ReviewStatus, { en: string; es: string }> = {
  draft: { en: "Draft · not reviewed", es: "Borrador · sin revisar" },
  ai_generated: { en: "AI-generated", es: "Generado por IA" },
  under_review: { en: "Under review", es: "En revisión" },
  approved: { en: "Approved", es: "Aprobado" },
  needs_revision: { en: "Needs revision", es: "Necesita revisión" },
  published: { en: "Published", es: "Publicado" },
  archived: { en: "Archived", es: "Archivado" },
};

export function AdminContentReview({
  rows,
  lang,
  pathTitles,
}: {
  rows: ContentReviewRow[];
  lang: Lang;
  pathTitles: Record<string, string>;
}) {
  const es = lang === "es";
  const [items, setItems] = useState(rows);
  const [notes, setNotes] = useState<Record<string, string>>(() =>
    Object.fromEntries(rows.map((row) => [`${row.content_type}:${row.content_id}`, row.review_notes ?? ""])),
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  async function save(type: "path" | "milestone", id: string, status: ReviewStatus) {
    const key = `${type}:${id}`;
    if (busy) return;
    if (status === "needs_revision" && (notes[key] ?? "").trim().length < 3) {
      setFeedback((current) => ({ ...current, [key]: es ? "Escribe qué necesita revisión." : "Write what needs revision." }));
      return;
    }
    setBusy(key);
    setFeedback((current) => ({ ...current, [key]: "" }));
    try {
      const response = await fetch("/api/admin/content-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: type, contentId: id, status, notes: notes[key] ?? "" }),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; review?: ContentReviewRow; error?: string };
      if (!response.ok || !data.ok || !data.review) {
        setFeedback((current) => ({
          ...current,
          [key]: data.error ?? (es ? "No se pudo guardar la revisión." : "Could not save the review."),
        }));
        return;
      }
      const review = data.review;
      setItems((list) =>
        list.map((row) =>
          row.content_type === type && row.content_id === id
            ? { ...row, ...review, content_type: row.content_type, content_id: row.content_id, path_id: row.path_id }
            : row,
        ),
      );
      setFeedback((current) => ({
        ...current,
        [key]: es ? "Revisión guardada." : "Review saved.",
      }));
    } catch {
      setFeedback((current) => ({
        ...current,
        [key]: es ? "Sin conexión. No se guardó la revisión." : "No connection. The review was not saved.",
      }));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="stack">
      <p className="small muted" style={{ maxWidth: "66ch" }}>
        {es
          ? "Cada recurso empieza como borrador sin revisión. Solo se muestra como aprobado cuando una persona con cuenta de administración guarda una revisión con su identidad y la fecha. No etiquetamos contenido como revisado por docentes sin una revisión registrada."
          : "Every resource starts as an unreviewed draft. It shows as approved only when an administrator saves a review with their identity and date. We never label content educator-reviewed without a recorded review."}
      </p>
      <div className="table-wrap">
        <table className="table-stack">
          <thead>
            <tr>
              <th scope="col">{es ? "Recurso" : "Resource"}</th>
              <th scope="col">{es ? "Estado" : "Status"}</th>
              <th scope="col">{es ? "Notas" : "Notes"}</th>
              <th scope="col">{es ? "Revisor" : "Reviewer"}</th>
              <th scope="col">{es ? "Acción" : "Action"}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((row) => {
              const key = `${row.content_type}:${row.content_id}`;
              return (
                <tr key={key}>
                  <td data-label={es ? "Recurso" : "Resource"}>
                    <strong style={{ display: "block", fontWeight: 600 }}>
                      {es ? row.title_es : row.title_en}
                    </strong>
                    <span className="tiny muted">
                      {row.content_type === "path" ? (es ? "Ruta completa" : "Whole path") : es ? "Hito" : "Milestone"} · v{row.version} · {pathTitles[row.path_id] ?? row.path_id}
                    </span>
                  </td>
                  <td data-label={es ? "Estado" : "Status"}>
                    <select
                      className="select"
                      aria-label={`${es ? "Estado de" : "Status for"} ${es ? row.title_es : row.title_en}`}
                      value={row.status}
                      onChange={(event) => {
                        const status = event.target.value as ReviewStatus;
                        setItems((list) =>
                          list.map((item) =>
                            item.content_type === row.content_type && item.content_id === row.content_id
                              ? { ...item, status }
                              : item,
                          ),
                        );
                      }}
                    >
                      {(Object.keys(STATUS_LABEL) as ReviewStatus[]).map((status) => (
                        <option key={status} value={status}>{STATUS_LABEL[status][lang]}</option>
                      ))}
                    </select>
                  </td>
                  <td data-label={es ? "Notas" : "Notes"}>
                    <input
                      className="input"
                      value={notes[key] ?? ""}
                      maxLength={1000}
                      aria-label={`${es ? "Notas de revisión para" : "Review notes for"} ${es ? row.title_es : row.title_en}`}
                      placeholder={es ? "Qué revisaste o qué falta" : "What you checked or what is missing"}
                      onChange={(event) => setNotes((current) => ({ ...current, [key]: event.target.value }))}
                    />
                  </td>
                  <td data-label={es ? "Revisor" : "Reviewer"}>
                    {row.reviewer_name ? (
                      <>
                        <span className="small">{row.reviewer_name}</span>
                        {row.reviewed_at ? (
                          <span className="tiny muted" style={{ display: "block" }}>
                            {new Date(row.reviewed_at).toISOString().slice(0, 10)}
                          </span>
                        ) : null}
                      </>
                    ) : (
                      <span className="tiny muted">{es ? "Sin revisión registrada" : "No recorded review"}</span>
                    )}
                  </td>
                  <td data-label={es ? "Acción" : "Action"}>
                    <div className="stack" style={{ gap: "0.25rem" }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={async () => await save(row.content_type, row.content_id, row.status)}
                        disabled={busy === key}
                      >
                        {busy === key ? (es ? "Guardando…" : "Saving…") : es ? "Guardar revisión" : "Save review"}
                      </button>
                      {feedback[key] ? <span className="tiny muted" role="status">{feedback[key]}</span> : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
