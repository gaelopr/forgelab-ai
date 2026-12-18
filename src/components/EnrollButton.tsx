"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function EnrollButton({
  pathId,
  enrolled,
  lang,
  label,
  context,
}: {
  pathId: string;
  enrolled: boolean;
  lang: "en" | "es";
  label?: string;
  context?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pathId, action: enrolled ? "leave" : "enroll" }),
      });
      if (!response.ok) throw new Error("failed");
      router.refresh();
    } catch {
      setError(lang === "es" ? "No se pudo guardar. Intenta de nuevo." : "Could not save. Try again.");
    } finally {
      setPending(false);
    }
  }

  const text = pending
    ? lang === "es" ? "Guardando…" : "Saving…"
    : label ?? (enrolled
      ? lang === "es" ? "Dejar esta ruta" : "Leave this path"
      : lang === "es" ? "Empezar esta ruta" : "Start this path");

  return (
    <div className="stack" style={{ gap: "0.35rem" }}>
      <button
        type="button"
        className={enrolled ? "btn btn-sm" : "btn btn-primary btn-sm"}
        onClick={toggle}
        disabled={pending}
        aria-label={context ? `${text}: ${context}` : undefined}
      >
        {text}
      </button>
      {error ? <p className="tiny" style={{ color: "var(--danger)" }} role="alert">{error}</p> : null}
    </div>
  );
}
