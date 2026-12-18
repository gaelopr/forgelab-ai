"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { t, type Lang } from "@/lib/i18n";

export function PortfolioEditor({
  entry,
  lang,
}: {
  entry: {
    id: string;
    projectId: string;
    title: string;
    summary: string;
    reflection: string;
    deliverable: string;
    isPublic: boolean;
  };
  lang: Lang;
}) {
  const router = useRouter();
  const [summary, setSummary] = useState(entry.summary);
  const [reflection, setReflection] = useState(entry.reflection);
  const [deliverable, setDeliverable] = useState(entry.deliverable);
  const [isPublic, setIsPublic] = useState(entry.isPublic);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [copied, setCopied] = useState(false);

  async function save() {
    setStatus("saving");
    try {
      const response = await fetch("/api/portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: entry.projectId,
          summary,
          reflection,
          deliverable,
          isPublic,
        }),
      });
      if (!response.ok) throw new Error("failed");
      setStatus("saved");
      router.refresh();
    } catch {
      setStatus("error");
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/p/${entry.id}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="stack">
      <div className="field">
        <label className="label" htmlFor={`summary-${entry.id}`}>
          {lang === "es" ? "Descripción del proyecto" : "Project description"}
        </label>
        <textarea
          className="textarea"
          id={`summary-${entry.id}`}
          rows={2}
          value={summary}
          onChange={(event) => setSummary(event.target.value)}
        />
      </div>
      <div className="field">
        <label className="label" htmlFor={`reflection-${entry.id}`}>{t(lang, "portfolio.reflection")}</label>
        <textarea
          className="textarea"
          id={`reflection-${entry.id}`}
          rows={3}
          value={reflection}
          onChange={(event) => setReflection(event.target.value)}
          placeholder={
            lang === "es"
              ? "Qué construiste, qué te costó y qué harías distinto."
              : "What you built, what was hard, and what you would do differently."
          }
        />
      </div>
      <div className="field">
        <label className="label" htmlFor={`deliverable-${entry.id}`}>
          {lang === "es" ? "Enlace a tu trabajo (opcional)" : "Link to your work (optional)"}
        </label>
        <input
          className="input"
          id={`deliverable-${entry.id}`}
          type="url"
          value={deliverable}
          onChange={(event) => setDeliverable(event.target.value)}
          placeholder="https://github.com/…"
        />
      </div>
      <label className="checkbox-row">
        <input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)} />
        <span>
          <strong style={{ fontSize: "0.9rem" }}>{t(lang, "portfolio.publish")}</strong>
          <span className="hint" style={{ display: "block" }}>
            {lang === "es"
              ? "Cualquier persona con el enlace podrá ver el proyecto. Tu correo nunca se muestra. Si eres menor, pide a un adulto de confianza que lo revise antes de publicarlo."
              : "Anyone with the link can see the project. Your email is never shown. If you are under 18, ask a trusted adult to review it before you publish."}
          </span>
        </span>
      </label>
      <div className="row">
        <button className="btn btn-primary btn-sm" type="button" onClick={save} disabled={status === "saving"}>
          {status === "saving" ? t(lang, "common.saving") : t(lang, "common.save")}
        </button>
        {isPublic ? (
          <button
            className="btn btn-sm btn-quiet"
            type="button"
            onClick={copyLink}
            aria-label={`${t(lang, "portfolio.copyLink")}: ${entry.title}`}
          >
            {copied ? (lang === "es" ? "Enlace copiado" : "Link copied") : t(lang, "portfolio.copyLink")}
          </button>
        ) : null}
        {status === "saved" ? <span className="tiny muted" role="status">{t(lang, "common.saved")}</span> : null}
        {status === "error" ? (
          <span className="tiny" style={{ color: "var(--danger)" }} role="alert">
            {lang === "es" ? "No se pudo guardar. Revisa tu conexión." : "Could not save. Check your connection."}
          </span>
        ) : null}
      </div>
    </div>
  );
}
