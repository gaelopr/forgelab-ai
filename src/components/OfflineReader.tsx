"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getDownload, listLocalNotes, queueProgress, saveLocalNote } from "@/lib/offline";
import type { LearningPath } from "@/content/types";
import { pick, t, type Lang } from "@/lib/i18n";
import { nowMs } from "@/lib/time";

export function OfflineReader({ pathId, lang }: { pathId: string; lang: Lang }) {
  const [path, setPath] = useState<LearningPath | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [noteStatus, setNoteStatus] = useState<Record<string, string>>({});
  const es = lang === "es";

  useEffect(() => {
    if (!pathId) return;
    let active = true;
    void (async () => {
      try {
        const saved = await listLocalNotes(pathId);
        if (active && saved.length) {
          setNotes(Object.fromEntries(saved.map((note) => [note.milestoneId, note.text])));
          return;
        }
      } catch {
        // IndexedDB may be unavailable in private browsing.
      }
      try {
        const raw = window.localStorage.getItem(`openlearn:offline-notes:${pathId}`);
        if (raw && active) {
          const parsed = JSON.parse(raw) as Record<string, string>;
          if (parsed && typeof parsed === "object") setNotes(parsed);
        }
      } catch {
        // A damaged local note file must not stop offline reading.
      }
    })();
    return () => {
      active = false;
    };
  }, [pathId]);

  async function saveNote(milestoneId: string, projectId: string, reflection: string) {
    if (reflection.trim().length < 3) {
      setNoteStatus((current) => ({
        ...current,
        [milestoneId]: es ? "Escribe una nota primero." : "Write a note first.",
      }));
      return;
    }
    try {
      const next = { ...notes, [milestoneId]: reflection };
      setNotes(next);
      await saveLocalNote({ pathId, milestoneId, text: reflection, updatedAt: nowMs() });
      await queueProgress({
        kind: "reflection",
        milestoneId,
        pathId,
        projectId,
        status: "in_progress",
        score: 0,
        evidence: "",
        reflection,
        updatedAt: nowMs(),
      });
      setNoteStatus((current) => ({
        ...current,
        [milestoneId]: es
          ? "Guardado en este dispositivo. Se sincronizará al recuperar conexión."
          : "Saved on this device. It will sync when you reconnect.",
      }));
    } catch {
      setNoteStatus((current) => ({
        ...current,
        [milestoneId]: es
          ? "No se pudo guardar en este navegador. Copia tu nota antes de cerrar."
          : "Could not save in this browser. Copy your note before closing.",
      }));
    }
  }

  useEffect(() => {
    void getDownload(pathId)
      .then((record) => {
        if (!record) {
          setState("missing");
          return;
        }
        const payload = record.payload as { path: LearningPath };
        setPath(payload.path);
        setState("ready");
      })
      .catch(() => setState("missing"));
  }, [pathId]);

  if (state === "loading") {
    return (
      <div className="stack">
        <h1 style={{ fontSize: "1.8rem" }}>{t(lang, "offline.openReader")}</h1>
        <p className="small muted" role="status">{t(lang, "common.loading")}</p>
      </div>
    );
  }
  if (state === "missing" || !path) {
    return (
      <div className="stack">
        <h1 style={{ fontSize: "1.8rem" }}>{t(lang, "offline.openReader")}</h1>
        <p className="banner banner-warn">
          {lang === "es"
            ? "Esta ruta no está descargada en este dispositivo."
            : "This path is not downloaded on this device."}
        </p>
        <Link className="btn" href="/offline">{t(lang, "offline.title")}</Link>
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <header className="stack">
        <p className="eyebrow">{t(lang, "common.offlineReady")}</p>
        <h1 style={{ fontSize: "1.8rem" }}>{pick(path.title, lang)}</h1>
        <p className="lede">{pick(path.tagline, lang)}</p>
        <p className="tiny muted">
          {lang === "es"
            ? "Las lecciones y tareas están guardadas aquí. Puedes escribir notas y reflexiones sin conexión; se sincronizan cuando vuelves."
            : "Lessons and tasks are stored here. You can write notes and reflections offline; they sync when you are back."}
        </p>
      </header>

      {path.stages.map((stage) => (
        <section className="stack" key={stage.id}>
          <div className="section-head">
            <div>
              <p className="eyebrow">{lang === "es" ? "Proyecto" : "Project"}</p>
              <h2 style={{ marginTop: "0.35rem" }}>{pick(stage.project.title, lang)}</h2>
            </div>
            <span className="mono tiny" style={{ color: "var(--ink-3)" }}>
              {String(stage.project.milestones.length).padStart(2, "0")} {lang === "es" ? "HITOS" : "MILESTONES"}
            </span>
          </div>
          <p className="small muted" style={{ maxWidth: "56ch" }}>{pick(stage.project.problem, lang)}</p>
          {stage.project.milestones.map((milestone, milestoneIndex) => (
            <article
              className="stack"
              key={milestone.id}
              style={{ borderTop: "1px solid var(--rule-strong)", paddingTop: "1.2rem" }}
            >
              <p className="eyebrow">{String(milestoneIndex + 1).padStart(2, "0")}</p>
              <h3 style={{ fontSize: "1.3rem" }}>{pick(milestone.title, lang)}</h3>
              <p className="small muted">{pick(milestone.building, lang)}</p>
              <p className="small">{pick(milestone.problem, lang)}</p>
              {milestone.objectives && milestone.objectives.length > 0 ? (
                <div className="stack" style={{ gap: "0.25rem" }}>
                  <p className="label">{es ? "Objetivos" : "Objectives"}</p>
                  <ul className="small" style={{ paddingLeft: "1.1rem" }}>
                    {milestone.objectives.map((objective, index) => (
                      <li key={index}>{pick(objective, lang)}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {milestone.theory.map((section, index) => (
                <div className="theory-block stack" key={index}>
                  <h4 style={{ fontSize: "0.98rem" }}>{pick(section.heading, lang)}</h4>
                  <p className="small">{pick(section.body, lang)}</p>
                  {section.example ? <pre className="code" tabIndex={0}>{section.example}</pre> : null}
                </div>
              ))}
              <div className="stack" style={{ gap: "0.3rem" }}>
                <p className="label">{es ? "Tarea práctica (instrucciones)" : "Hands-on task (instructions)"}</p>
                <p className="small">{pick(milestone.handsOn.instructions, lang)}</p>
                {milestone.handsOn.starter ? (
                  <pre className="code" tabIndex={0}>{milestone.handsOn.starter}</pre>
                ) : null}
              </div>
              <div className="stack">
                <p className="label">{lang === "es" ? "Pasos guiados" : "Guided steps"}</p>
                <ol className="small" style={{ paddingLeft: "1.1rem" }}>
                  {milestone.guided.map((step, index) => (
                    <li key={index}>{pick(step, lang)}</li>
                  ))}
                </ol>
              </div>
              <div className="stack">
                <p className="label">{lang === "es" ? "Pistas preparadas" : "Prepared hints"}</p>
                <ul className="small" style={{ paddingLeft: "1.1rem" }}>
                  {milestone.hints.map((hint, index) => (
                    <li key={index}>{pick(hint, lang)}</li>
                  ))}
                </ul>
              </div>
              <div className="stack" style={{ gap: "0.4rem" }}>
                <label className="label" htmlFor={`offline-note-${milestone.id}`}>
                  {es ? "Nota o reflexión sin conexión" : "Offline note or reflection"}
                </label>
                <textarea
                  className="textarea"
                  id={`offline-note-${milestone.id}`}
                  rows={3}
                  value={notes[milestone.id] ?? ""}
                  onChange={(event) => {
                    const value = event.target.value;
                    setNotes((current) => ({ ...current, [milestone.id]: value }));
                    void saveLocalNote({ pathId, milestoneId: milestone.id, text: value, updatedAt: nowMs() }).catch(() => {
                      try {
                        window.localStorage.setItem(
                          `openlearn:offline-notes:${pathId}`,
                          JSON.stringify({ ...notes, [milestone.id]: value }),
                        );
                      } catch {
                        // Storage may be full; the note stays in the textarea.
                      }
                    });
                  }}
                  placeholder={
                    es
                      ? "Escribe qué entendiste, qué te costó o qué probarías después."
                      : "Write what you understood, what was hard, or what you would try next."
                  }
                />
                <div className="row">
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={async () => await saveNote(milestone.id, stage.project.id, notes[milestone.id] ?? "")}
                  >
                    {es ? "Guardar para sincronizar" : "Save for sync"}
                  </button>
                  {noteStatus[milestone.id] ? (
                    <span className="tiny muted" role="status">{noteStatus[milestone.id]}</span>
                  ) : null}
                </div>
              </div>
              <p className="tiny muted">
                {lang === "es"
                  ? "Para validar las pruebas de este hito necesitas conexión. Las notas se guardan en tu dispositivo y se envían después."
                  : "Validating this milestone's checks needs a connection. Notes are saved on your device and sent later."}
              </p>
            </article>
          ))}
        </section>
      ))}
    </div>
  );
}
