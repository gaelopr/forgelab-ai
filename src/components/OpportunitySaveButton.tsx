"use client";

import { useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import type { Lang } from "@/lib/i18n";

export function OpportunitySaveButton({
  opportunityId,
  initialSaved,
  lang,
}: {
  opportunityId: string;
  initialSaved: boolean;
  lang: Lang;
}) {
  const es = lang === "es";
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    if (busy) return;
    const next = !saved;
    setBusy(true);
    setError(null);
    setSaved(next);
    try {
      const response = await fetch("/api/opportunities/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opportunityId, save: next }),
      });
      if (!response.ok) throw new Error("failed");
    } catch {
      setSaved(!next);
      setError(
        es
          ? "No se pudo guardar. Necesitas conexión para guardar oportunidades."
          : "Could not save. You need a connection to save opportunities.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack" style={{ gap: "0.4rem" }}>
      <button
        type="button"
        className="btn btn-sm"
        onClick={toggle}
        disabled={busy}
        aria-pressed={saved}
      >
        {saved ? <BookmarkCheck size={15} aria-hidden="true" /> : <Bookmark size={15} aria-hidden="true" />}
        {saved ? es ? "Guardada en tu cuenta" : "Saved to your account" : es ? "Guardar oportunidad" : "Save opportunity"}
      </button>
      {error ? <p className="tiny muted" role="alert">{error}</p> : null}
    </div>
  );
}
