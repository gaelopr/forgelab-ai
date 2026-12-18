"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, CloudOff, RefreshCw } from "lucide-react";
import { SandboxRunner } from "./SandboxRunner";
import { briefForProject, RUBRIC_LEVELS } from "@/content/projects";
import { getLocalDraft, saveLocalDraft } from "@/lib/offline";
import { t, type Lang } from "@/lib/i18n";

interface FileEntry {
  name: string;
  content: string;
}

interface MilestoneItem {
  id: string;
  title: string;
  done: boolean;
  unlocked: boolean;
  href: string;
  minutes: number;
}

interface SubmissionInfo {
  deliverable: string;
  reflection: string;
  totalScore: number;
  feedback: { label: string; level: number; auto: boolean; feedback: string; weight?: number }[];
  note?: string;
}

type SaveState = "local" | "pending" | "syncing" | "synced" | "offline" | "error" | "rate" | "conflict";

export function WorkspaceEditor({
  projectId,
  language,
  initialFiles,
  initialDraft,
  initialSubmission,
  milestones,
  lang,
}: {
  projectId: string;
  language: "javascript" | "html" | "python" | "worksheet" | "writing";
  initialFiles: FileEntry[];
  initialDraft: { files: FileEntry[]; updatedAt: number } | null;
  initialSubmission: SubmissionInfo | null;
  milestones: MilestoneItem[];
  lang: Lang;
}) {
  const es = lang === "es";
  const brief = briefForProject(projectId);
  const storageKey = `openlearn:workspace:${projectId}`;
  const [files, setFiles] = useState<FileEntry[]>(initialFiles);
  const [active, setActive] = useState(initialFiles[0]?.name ?? "main.js");
  const [runToken, setRunToken] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(0);
  const [saveState, setSaveState] = useState<SaveState>("local");
  const [restoreNote, setRestoreNote] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(initialDraft?.updatedAt ?? null);
  const [submission, setSubmission] = useState<SubmissionInfo | null>(initialSubmission);
  const [deliverable, setDeliverable] = useState(initialSubmission?.deliverable ?? "");
  const [reflection, setReflection] = useState(initialSubmission?.reflection ?? "");
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedNow, setSubmittedNow] = useState(false);
  const filesRef = useRef(files);
  const stampRef = useRef(0);
  const syncRef = useRef<(stamp: number) => Promise<void>>(() => Promise.resolve());
  const saveStateRef = useRef<SaveState>("local");

  // Restore the newest copy on mount: the server draft if it is newer, or a
  // newer local copy that was saved before the last sync.
  useEffect(() => {
    // Deferred by one task so the first client paint matches the server HTML.
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      let local: { files: FileEntry[]; updatedAt: number } | null = null;
      try {
        const record = await getLocalDraft(projectId);
        if (record && Array.isArray(record.files) && record.files.length) {
          local = { files: record.files, updatedAt: Number(record.updatedAt) || 0 };
        }
      } catch {
        // IndexedDB may be unavailable in private browsing.
      }
      if (cancelled) return;

      let chosen = initialFiles;
      let chosenUpdatedAt = 0;
      let chosenState: SaveState = "local";
      let note: string | null = null;
      if (initialDraft && local && local.updatedAt > initialDraft.updatedAt + 5000) {
        chosen = local.files;
        chosenUpdatedAt = local.updatedAt;
        chosenState = "pending";
        note = es
          ? "Restauramos una copia local más reciente que la del servidor. Se sincronizará ahora."
          : "We restored a local copy newer than the server copy. It will sync now.";
      } else if (initialDraft) {
        chosen = initialDraft.files;
        chosenUpdatedAt = initialDraft.updatedAt;
        chosenState = "synced";
        if (local && local.updatedAt > 0 && local.updatedAt < initialDraft.updatedAt && JSON.stringify(local.files) !== JSON.stringify(initialDraft.files)) {
          note = es
            ? "Cargamos la copia más reciente de tu cuenta. Tu copia local anterior se conservó en el dispositivo."
            : "We loaded the newest copy from your account. Your earlier local copy was kept on this device.";
        }
        saveLocalDraft({ projectId, files: chosen, updatedAt: chosenUpdatedAt }).catch(() => undefined);
      } else if (local) {
        chosen = local.files;
        chosenUpdatedAt = local.updatedAt;
        chosenState = local.updatedAt > 0 ? "pending" : "local";
      }

      if (note) setRestoreNote(note);
      setFiles(chosen);
      filesRef.current = chosen;
      setActive(chosen[0]?.name ?? "main.js");
      setUpdatedAt(chosenUpdatedAt);
      stampRef.current = chosenUpdatedAt;
      setSaveState(chosenState);
      setHydrated(true);
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [projectId, initialDraft, initialFiles, es]);

  const current = useMemo(
    () => files.find((file) => file.name === active) ?? files[0],
    [files, active],
  );

  const persistLocal = useCallback(
    (next: FileEntry[], stamp: number) => {
      void saveLocalDraft({ projectId, files: next, updatedAt: stamp }).catch(() => {
        try {
          window.localStorage.setItem(storageKey, JSON.stringify({ files: next, updatedAt: stamp }));
        } catch {
          // If local storage is full, the in-memory copy and server sync still work.
        }
      });
    },
    [projectId, storageKey],
  );

  const syncDraft = useCallback(
    async (stamp: number) => {
      if (!stamp) return;
      setSaveState("syncing");
      try {
        const response = await fetch("/api/project/draft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ projectId, files: filesRef.current, updatedAt: stamp }),
        });
        const data = (await response.json().catch(() => ({}))) as {
          applied?: boolean;
          conflict?: boolean;
          error?: string;
        };
        if (response.status === 429) {
          if (stampRef.current === stamp) setSaveState("rate");
          return;
        }
        if (!response.ok) {
          if (stampRef.current === stamp) setSaveState("error");
          return;
        }
        if (data.conflict) {
          if (stampRef.current === stamp) setSaveState("conflict");
          return;
        }
        setLastSyncedAt(stamp);
        if (stampRef.current === stamp) setSaveState("synced");
      } catch {
        if (stampRef.current === stamp) setSaveState("offline");
      }
    },
    [projectId],
  );

  // Keep refs current for timers and event listeners without touching them during render.
  useEffect(() => {
    syncRef.current = syncDraft;
  }, [syncDraft]);
  useEffect(() => {
    saveStateRef.current = saveState;
  }, [saveState]);

  // Debounced server autosave after each edit. The local copy is written first.
  useEffect(() => {
    if (!hydrated || !updatedAt) return;
    if (saveStateRef.current === "conflict" || saveStateRef.current === "synced") return;
    const timer = window.setTimeout(() => {
      void syncRef.current(stampRef.current);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [hydrated, updatedAt]);

  useEffect(() => {
    const onOnline = () => {
      if (stampRef.current && (saveStateRef.current === "offline" || saveStateRef.current === "error")) {
        void syncRef.current(stampRef.current);
      }
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  function update(next: FileEntry[]) {
    const stamp = Date.now();
    filesRef.current = next;
    stampRef.current = stamp;
    setFiles(next);
    setUpdatedAt(stamp);
    persistLocal(next, stamp);
    if (saveStateRef.current !== "conflict") setSaveState("pending");
  }

  function updateContent(content: string) {
    update(files.map((file) => (file.name === active ? { ...file, content } : file)));
  }

  function addFile() {
    const name = window.prompt(es ? "Nombre del archivo" : "File name", "notes.txt")?.trim();
    if (!name) return;
    if (files.some((file) => file.name === name)) return;
    const next = [...files, { name, content: "" }];
    setActive(name);
    update(next);
  }

  function removeFile() {
    if (files.length <= 1) return;
    const next = files.filter((file) => file.name !== active);
    setActive(next[0].name);
    update(next);
  }

  function download() {
    if (!current) return;
    const blob = new Blob([current.content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = current.name;
    link.click();
    URL.revokeObjectURL(url);
  }

  function retrySync() {
    if (stampRef.current) {
      setSaveState("syncing");
      void syncRef.current(stampRef.current);
    }
  }

  async function submitProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!brief || submitting) return;
    setSubmitError(null);
    const missingSelf = brief.rubric.filter((criterion) => {
      if (criterion.auto) return false;
      const value = ratings[criterion.id];
      return !(value >= 1 && value <= 4);
    });
    if (missingSelf.length > 0) {
      setSubmitError(
        es
          ? "Completa tu autoevaluación en todos los criterios que no se comprueban automáticamente."
          : "Rate every criterion that is not checked automatically before you submit.",
      );
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/projects/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          deliverable,
          reflection,
          rubric: ratings,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        totalScore?: number;
        feedback?: SubmissionInfo["feedback"];
        note?: string;
      };
      if (!response.ok || !data.ok) {
        setSubmitError(data.error ?? (es ? "No se pudo entregar el proyecto." : "Could not submit the project."));
        setSubmitting(false);
        return;
      }
      setSubmission({
        deliverable,
        reflection,
        totalScore: data.totalScore ?? 0,
        feedback: data.feedback ?? [],
        note: data.note,
      });
      setSubmittedNow(true);
      setSubmitting(false);
    } catch {
      setSubmitError(
        es
          ? "Sin conexión. Tu borrador está guardado en este dispositivo. Vuelve a intentar la entrega cuando tengas conexión."
          : "No connection. Your draft is saved on this device. Try the submission again when you are online.",
      );
      setSubmitting(false);
    }
  }

  const completedCount = milestones.filter((item) => item.done).length;
  const allDone = milestones.length > 0 && completedCount === milestones.length;
  const isHtml = current?.name.endsWith(".html");
  const isCode = language === "javascript" || language === "html" || language === "python";
  const canRun = language === "javascript" && !isHtml;

  const saveLabel: Record<SaveState, string> = {
    local: es ? "Guardado en este dispositivo" : "Saved on this device",
    pending: es ? "Cambios guardados en este dispositivo · esperando sincronizar" : "Changes saved on this device · waiting to sync",
    syncing: es ? "Sincronizando…" : "Syncing…",
    synced: es ? "Guardado y sincronizado en tu cuenta" : "Saved and synced to your account",
    offline: es ? "Sin conexión · guardado en este dispositivo, pendiente de sincronizar" : "Offline · saved on this device, waiting to sync",
    error: es ? "No se pudo sincronizar · tu borrador sigue en este dispositivo" : "Sync failed · your draft is still on this device",
    rate: es ? "Autoguardado en pausa temporal · tu borrador sigue en este dispositivo" : "Autosave paused for now · your draft is still on this device",
    conflict: es ? "Hay una copia más nueva en tu cuenta · conservamos tu copia local" : "A newer copy exists in your account · your local copy is preserved",
  };

  return (
    <div className="stack-lg">
      <section className="project-checklist plate" aria-labelledby="checklist-heading">
        <div className="plate-body stack" style={{ gap: "0.7rem" }}>
          <div className="row-between">
            <h2 id="checklist-heading" style={{ fontSize: "1.1rem" }}>
              {es ? "Lista de progreso del proyecto" : "Project progress checklist"}
            </h2>
            <span className="badge badge-ok">
              {completedCount} / {milestones.length}
            </span>
          </div>
          <div className="progress-track" aria-hidden="true">
            <span style={{ width: `${milestones.length ? Math.round((completedCount / milestones.length) * 100) : 0}%` }} />
          </div>
          <ul className="checklist">
            {milestones.map((item) => (
              <li key={item.id} data-done={item.done ? "true" : "false"}>
                <span className="check-box" aria-hidden="true">{item.done ? "✓" : ""}</span>
                {item.done ? (
                  <span>{item.title}</span>
                ) : item.unlocked ? (
                  <Link href={item.href}>{item.title}</Link>
                ) : (
                  <span className="muted">{item.title} · {es ? "bloqueado" : "locked"}</span>
                )}
                <span className="tiny muted" style={{ marginLeft: "auto", whiteSpace: "nowrap" }}>
                  {item.minutes} {t(lang, "common.minutes")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="workspace-card">
        <div className="file-bar">
          <div role="group" aria-label={t(lang, "workspace.files")} style={{ display: "flex", flexWrap: "wrap" }}>
            {files.map((file) => (
              <button
                key={file.name}
                type="button"
                aria-pressed={file.name === active}
                className="file-tab"
                onClick={() => setActive(file.name)}
              >
                {file.name}
              </button>
            ))}
          </div>
          <div className="row" style={{ gap: "0.4rem" }}>
            <button type="button" className="btn btn-sm btn-quiet" onClick={addFile}>
              + {t(lang, "workspace.newFile")}
            </button>
            <button type="button" className="btn btn-sm btn-quiet" onClick={download}>
              {es ? "Descargar" : "Download"}
            </button>
            <button type="button" className="btn btn-sm btn-quiet" onClick={removeFile} disabled={files.length <= 1}>
              {t(lang, "offline.delete")}
            </button>
          </div>
        </div>

        <div className="stack" style={{ gap: "0.5rem", padding: "0.8rem 1rem 0" }}>
          <div className="row" role="status" style={{ gap: "0.45rem", flexWrap: "wrap" }}>
            <span
              className={`badge ${
                saveState === "synced"
                  ? "badge-ok"
                  : saveState === "offline" || saveState === "error" || saveState === "conflict"
                    ? "badge-warm"
                    : ""
              }`}
            >
              {saveState === "offline" || saveState === "error" ? (
                <CloudOff size={13} aria-hidden="true" style={{ verticalAlign: "-2px", marginRight: "0.25rem" }} />
              ) : saveState === "synced" ? (
                <CheckCircle2 size={13} aria-hidden="true" style={{ verticalAlign: "-2px", marginRight: "0.25rem" }} />
              ) : null}
              {saveLabel[saveState]}
            </span>
            {(saveState === "offline" || saveState === "error" || saveState === "rate") && updatedAt ? (
              <button type="button" className="btn btn-sm" onClick={retrySync}>
                <RefreshCw size={13} aria-hidden="true" /> {es ? "Reintentar sincronización" : "Retry sync"}
              </button>
            ) : null}
          </div>
          {lastSyncedAt && saveState !== "offline" && saveState !== "conflict" ? (
            <p className="tiny muted">
              {es ? "Última copia en tu cuenta: " : "Last copy in your account: "}
              {new Intl.DateTimeFormat(es ? "es-ES" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(lastSyncedAt))}
            </p>
          ) : null}
          {restoreNote ? <p className="banner small">{restoreNote}</p> : null}
          {saveState === "conflict" ? (
            <p className="banner banner-warn small">
              {es
                ? "Otra copia guardada en tu cuenta es más reciente. No la sobrescribimos. Tu copia local sigue aquí y en el registro de conflictos; recarga la página para usar la copia de tu cuenta."
                : "Another copy in your account is newer. We did not overwrite it. Your local copy is still here and in the conflict log; reload the page to use the copy from your account."}
            </p>
          ) : null}
        </div>

        <div className="workspace-editor-wrap">
          <label className="sr-only" htmlFor="workspace-editor">
            {isCode
              ? es ? "Editor de código" : "Code editor"
              : es ? "Área de escritura" : "Writing area"}
          </label>
          <textarea
            id="workspace-editor"
            className={isCode ? "editor" : "editor-light"}
            spellCheck={!isCode}
            value={current?.content ?? ""}
            onChange={(event) => updateContent(event.target.value)}
            style={{ minHeight: "24rem" }}
          />
        </div>

        <div className="row" style={{ padding: "0.8rem 1rem 1rem", flexWrap: "wrap" }}>
          {canRun ? (
            <button type="button" className="btn btn-primary" onClick={() => setRunToken((n) => n + 1)}>
              {t(lang, "workspace.run")} ▸
            </button>
          ) : null}
          {language === "html" ? (
            <button type="button" className="btn btn-primary" onClick={() => setRunToken((n) => n + 1)}>
              {t(lang, "workspace.preview")}
            </button>
          ) : null}
          <Link className="btn btn-quiet" href={`/tutor?milestone=${milestones[0]?.id ?? ""}&mode=mentor`}>
            {es ? "Pedir ayuda al mentor de proyecto" : "Ask the project mentor"}
          </Link>
        </div>

        {language === "python" ? <p className="banner banner-warn" style={{ margin: "0 1rem 1rem" }}>{t(lang, "workspace.pythonNote")}</p> : null}

        {language === "html" ? (
          <SandboxRunner code={current?.content ?? ""} language="html" runToken={runToken} lang={lang} />
        ) : canRun ? (
          <SandboxRunner code={current?.content ?? ""} language="javascript" runToken={runToken} lang={lang} />
        ) : null}
      </section>

      <section id="submission" className="plate" aria-labelledby="submission-heading">
        <div className="plate-body stack" style={{ gap: "0.9rem" }}>
          <div>
            <p className="eyebrow">{es ? "Entrega y evaluación" : "Submission and evaluation"}</p>
            <h2 id="submission-heading" style={{ fontSize: "1.4rem", marginTop: "0.3rem" }}>
              {es ? "Tu entregable y tu reflexión" : "Your deliverable and reflection"}
            </h2>
          </div>

          {!allDone ? (
            <p className="banner banner-warn small">
              {es
                ? `Completa todos los hitos antes de entregar (${completedCount} de ${milestones.length}). Puedes escribir tu borrador ahora; se guarda en este dispositivo.`
                : `Finish every milestone before submitting (${completedCount} of ${milestones.length}). You can write your draft now; it is saved on this device.`}
            </p>
          ) : null}

          <form className="stack" onSubmit={submitProject} style={{ gap: "0.9rem" }}>
            <div className="field">
              <label className="label" htmlFor="deliverable">
                {es ? "Enlace o nota del entregable" : "Deliverable link or note"}
              </label>
              <input
                className="input"
                id="deliverable"
                value={deliverable}
                onChange={(event) => setDeliverable(event.target.value)}
                placeholder={es ? "Pega un enlace o describe dónde está tu entregable" : "Paste a link or describe where your deliverable is"}
                maxLength={500}
              />
              <p className="hint">
                {es
                  ? "Puedes usar el archivo que descargaste del espacio de trabajo o un enlace público si lo tienes."
                  : "You can use the file you downloaded from the workspace or a public link if you have one."}
              </p>
            </div>

            <div className="field">
              <label className="label" htmlFor="reflection">
                {es ? "Reflexión" : "Reflection"}
              </label>
              <textarea
                className="textarea"
                id="reflection"
                rows={5}
                value={reflection}
                onChange={(event) => setReflection(event.target.value)}
                maxLength={4000}
                placeholder={
                  brief?.reflection
                    .map((question) => (es ? question.es ?? question.en : question.en))
                    .join(" ") ?? ""
                }
              />
              {brief?.reflection?.length ? (
                <ul className="hint" style={{ paddingLeft: "1rem", marginTop: "0.35rem" }}>
                  {brief.reflection.map((question, index) => (
                    <li key={index}>{es ? question.es ?? question.en : question.en}</li>
                  ))}
                </ul>
              ) : null}
            </div>

            {brief?.subjectiveNote ? (
              <p className="small muted">{es ? brief.subjectiveNote.es ?? brief.subjectiveNote.en : brief.subjectiveNote.en}</p>
            ) : null}

            <fieldset className="rubric-fieldset">
              <legend className="label">{es ? "Rúbrica del proyecto" : "Project rubric"}</legend>
              {brief?.rubric.map((criterion) => {
                const auto = Boolean(criterion.auto);
                const autoText =
                  criterion.auto === "milestones"
                    ? es ? "Se comprueba automáticamente con los hitos completados." : "Checked automatically from completed milestones."
                    : criterion.auto === "deliverable"
                      ? es ? "Se comprueba automáticamente con los hitos y el entregable." : "Checked automatically from milestones and the deliverable."
                      : es ? "Se comprueba automáticamente con la extensión de tu reflexión." : "Checked automatically from the length of your reflection.";
                return (
                  <div className="rubric-row" key={criterion.id}>
                    <div>
                      <p style={{ fontWeight: 600 }}>
                        {es ? criterion.label.es ?? criterion.label.en : criterion.label.en}{" "}
                        <span className="badge">{criterion.weight}%</span>
                      </p>
                      <p className="tiny muted">
                        {es ? criterion.description.es ?? criterion.description.en : criterion.description.en}
                      </p>
                      {auto ? (
                        <p className="tiny muted" style={{ marginTop: "0.25rem" }}>{autoText}</p>
                      ) : (
                        <div className="rating-row" role="group" aria-label={es ? `Nivel para ${criterion.label.es ?? criterion.label.en}` : `Level for ${criterion.label.en}`}>
                          {RUBRIC_LEVELS.map((level) => (
                            <button
                              key={level.value}
                              type="button"
                              className="rating-pill"
                              aria-pressed={ratings[criterion.id] === level.value}
                              onClick={() =>
                                setRatings((currentRatings) => ({ ...currentRatings, [criterion.id]: level.value }))
                              }
                            >
                              {level.value} · {es ? level.label.es ?? level.label.en : level.label.en}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </fieldset>

            {submitError ? (
              <p className="banner banner-danger" role="alert">{submitError}</p>
            ) : null}

            <div className="row" style={{ flexWrap: "wrap" }}>
              <button className="btn btn-primary" type="submit" disabled={submitting || !allDone || !brief}>
                {submitting
                  ? es ? "Entregando…" : "Submitting…"
                  : es ? "Entregar proyecto y evaluar" : "Submit project and evaluate"}
              </button>
              {!allDone ? (
                <span className="tiny muted">
                  {es ? "La entrega se abre al completar todos los hitos." : "Submission opens when every milestone is complete."}
                </span>
              ) : null}
            </div>
            <p className="tiny muted">
              {es
                ? "La evaluación combina comprobaciones automáticas con tu autoevaluación. No fue revisada por un docente."
                : "The evaluation combines automatic checks with your self-assessment. It was not reviewed by an educator."}
            </p>
          </form>

          {submission ? (
            <div className="submission-result stack" aria-live="polite">
              <div className="row-between" style={{ flexWrap: "wrap", gap: "0.5rem" }}>
                <h3 style={{ fontSize: "1.15rem" }}>
                  {submittedNow
                    ? es ? "Proyecto entregado" : "Project submitted"
                    : es ? "Última evaluación" : "Latest evaluation"}
                </h3>
                <span className="badge badge-ok">
                  {es ? "Puntuación de rúbrica (estimación)" : "Rubric score (estimate)"}: {submission.totalScore}%
                </span>
              </div>
              <p className="small muted">
                {submission.note ??
                  (es
                    ? "Combina comprobaciones automáticas con tu autoevaluación. No fue revisada por un docente."
                    : "Combines automatic checks with your self-assessment. It was not reviewed by an educator.")}
              </p>
              <ul className="feedback-list">
                {submission.feedback.map((item, index) => (
                  <li key={index}>
                    <p style={{ fontWeight: 600 }}>
                      {item.label} · {item.level} / 4{" "}
                      <span className="badge">{item.auto ? (es ? "Automático" : "Automatic") : es ? "Autoevaluación" : "Self-assessment"}</span>
                    </p>
                    <p className="small muted">{item.feedback}</p>
                  </li>
                ))}
              </ul>
              <p className="small">
                {submission.reflection}
              </p>
              <div className="row" style={{ flexWrap: "wrap" }}>
                <Link className="btn btn-sm" href="/portfolio">
                  {es ? "Ver en el portafolio" : "View in portfolio"}
                </Link>
                <Link className="btn btn-sm btn-quiet" href="/knowledge">
                  {es ? "Ver mapa de conocimiento" : "View knowledge map"}
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
