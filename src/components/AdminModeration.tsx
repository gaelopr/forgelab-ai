"use client";

import { useState } from "react";
import type { ModerationReport } from "@/lib/admin-store";
import type { Lang } from "@/lib/i18n";

export function AdminModeration({
  reports,
  lang,
}: {
  reports: ModerationReport[];
  lang: Lang;
}) {
  const es = lang === "es";
  const [items, setItems] = useState(reports);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Record<number, string>>({});

  async function act(reportId: number, action: "remove_post" | "restore_post" | "resolve" | "dismiss") {
    if (busy) return;
    const note = (notes[reportId] ?? "").trim();
    if ((action === "remove_post" || action === "dismiss") && note.length < 3) {
      setFeedback((current) => ({
        ...current,
        [reportId]: es ? "Escribe un motivo breve para la decisión." : "Write a short reason for the decision.",
      }));
      return;
    }
    setBusy(reportId);
    setFeedback((current) => ({ ...current, [reportId]: "" }));
    try {
      const response = await fetch("/api/admin/moderation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, action, notes: note }),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; report?: ModerationReport; error?: string };
      if (!response.ok || !data.ok || !data.report) {
        setFeedback((current) => ({
          ...current,
          [reportId]: data.error ?? (es ? "No se pudo guardar la acción." : "Could not save the action."),
        }));
        return;
      }
      const updated = data.report;
      setItems((list) => list.map((item) => (item.id === reportId ? { ...item, ...updated } : item)));
      setFeedback((current) => ({ ...current, [reportId]: es ? "Decisión guardada." : "Decision saved." }));
    } catch {
      setFeedback((current) => ({
        ...current,
        [reportId]: es ? "Sin conexión. No se guardó la decisión." : "No connection. The decision was not saved.",
      }));
    } finally {
      setBusy(null);
    }
  }

  if (!items.length) {
    return <p className="small muted">{es ? "No hay reportes de círculos." : "There are no circle reports."}</p>;
  }

  return (
    <div className="stack">
      {items.map((report) => (
        <article className="plate" key={report.id}>
          <div className="plate-body stack" style={{ gap: "0.65rem" }}>
            <div className="row" style={{ gap: "0.45rem", flexWrap: "wrap" }}>
              <span className={`badge ${report.status === "open" ? "badge-warn" : report.status === "resolved" ? "badge-ok" : ""}`}>
                {report.status === "open" ? (es ? "Abierto" : "Open") : report.status === "resolved" ? (es ? "Resuelto" : "Resolved") : es ? "Descartado" : "Dismissed"}
              </span>
              <span className="badge">{report.circle_name}</span>
              <span className="tiny muted">{new Date(report.created_at).toISOString().slice(0, 16).replace("T", " ")}</span>
            </div>
            <p className="small">
              <strong>{es ? "Motivo del reporte:" : "Report reason:"}</strong> {report.reason}
            </p>
            {report.post_id ? (
              <div className="stack" style={{ gap: "0.2rem" }}>
                <p className="eyebrow">
                  {es ? "Mensaje reportado" : "Reported post"} · {report.post_author ?? (es ? "Cuenta eliminada" : "Deleted account")}
                  {report.post_hidden ? ` · ${es ? "oculto" : "hidden"}` : ""}
                </p>
                <p className="small">{report.post_body ?? (es ? "El mensaje ya no existe." : "The post no longer exists.")}</p>
              </div>
            ) : (
              <p className="tiny muted">{es ? "Reporte sin mensaje asociado." : "Report without an attached post."}</p>
            )}
            {report.moderator_action ? (
              <p className="tiny muted">
                {es ? "Acción:" : "Action:"} {report.moderator_action}
                {report.resolution_notes ? ` · ${report.resolution_notes}` : ""}
                {report.resolved_at ? ` · ${new Date(report.resolved_at).toISOString().slice(0, 10)}` : ""}
              </p>
            ) : null}
            <div className="field">
              <label className="label" htmlFor={`moderation-note-${report.id}`}>
                {es ? "Nota de moderación" : "Moderation note"}
              </label>
              <input
                className="input"
                id={`moderation-note-${report.id}`}
                value={notes[report.id] ?? ""}
                maxLength={500}
                onChange={(event) => setNotes((current) => ({ ...current, [report.id]: event.target.value }))}
                placeholder={es ? "Explica la decisión (obligatorio para quitar o descartar)" : "Explain the decision (required to remove or dismiss)"}
              />
            </div>
            <div className="row" style={{ flexWrap: "wrap", gap: "0.4rem" }}>
              {report.post_id && !report.post_hidden ? (
                <button type="button" className="btn btn-sm btn-danger" onClick={async () => await act(report.id, "remove_post")} disabled={busy === report.id}>
                  {es ? "Quitar mensaje" : "Remove post"}
                </button>
              ) : null}
              {report.post_id && report.post_hidden ? (
                <button type="button" className="btn btn-sm btn-quiet" onClick={async () => await act(report.id, "restore_post")} disabled={busy === report.id}>
                  {es ? "Restaurar mensaje" : "Restore post"}
                </button>
              ) : null}
              <button type="button" className="btn btn-sm btn-quiet" onClick={async () => await act(report.id, "resolve")} disabled={busy === report.id}>
                {es ? "Marcar resuelto" : "Mark resolved"}
              </button>
              <button type="button" className="btn btn-sm btn-quiet" onClick={async () => await act(report.id, "dismiss")} disabled={busy === report.id}>
                {es ? "Descartar" : "Dismiss"}
              </button>
              {feedback[report.id] ? <span className="tiny muted" role="status">{feedback[report.id]}</span> : null}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
