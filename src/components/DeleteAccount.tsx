"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { t, type Lang } from "@/lib/i18n";
import { clearAllLocalData } from "@/lib/offline";

export function DeleteAccount({ lang }: { lang: Lang }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function remove() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm }),
      });
      if (!response.ok) {
        setError(lang === "es" ? "Escribe DELETE para confirmar." : "Type DELETE to confirm.");
        setPending(false);
        return;
      }
      await clearAllLocalData();
      router.push("/");
      router.refresh();
    } catch {
      setError(lang === "es" ? "No se pudo borrar la cuenta." : "Could not delete the account.");
      setPending(false);
    }
  }

  return (
    <div className="stack">
      <p className="small muted">{t(lang, "settings.deleteHint")}</p>
      <div className="field">
        <label className="label" htmlFor="delete-confirm">{t(lang, "settings.deleteConfirm")}</label>
        <input
          className="input"
          id="delete-confirm"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          autoComplete="off"
        />
      </div>
      {error ? <p className="banner banner-danger" role="alert">{error}</p> : null}
      <button
        className="btn btn-danger"
        type="button"
        onClick={remove}
        disabled={confirm !== "DELETE" || pending}
      >
        {pending ? t(lang, "common.loading") : t(lang, "settings.delete")}
      </button>
    </div>
  );
}
