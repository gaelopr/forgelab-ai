"use client";

import { useEffect, useState } from "react";
import { pendingCount, syncOutbox } from "@/lib/offline";

export function OfflineStatus({ lang }: { lang: "en" | "es" }) {
  const [online, setOnline] = useState(true);
  const [pending, setPending] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const update = () => {
      setOnline(navigator.onLine);
      pendingCount().then(setPending).catch(() => undefined);
    };
    const initial = window.setTimeout(update, 0);
    const onSynced = (event: Event) => {
      update();
      const detail = (event as CustomEvent<{ applied?: number; conflicts?: number; failed?: number }>).detail;
      if (detail) {
        setMessage(
          lang === "es"
            ? `Sincronizado: ${detail.applied ?? 0} guardados, ${detail.conflicts ?? 0} conflictos, ${detail.failed ?? 0} pendientes.`
            : `Synced: ${detail.applied ?? 0} saved, ${detail.conflicts ?? 0} conflicts, ${detail.failed ?? 0} still pending.`,
        );
      }
    };
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    window.addEventListener("openlearn:outbox", update);
    window.addEventListener("openlearn:sync", onSynced);
    const interval = window.setInterval(update, 15000);
    return () => {
      window.clearTimeout(initial);
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      window.removeEventListener("openlearn:outbox", update);
      window.removeEventListener("openlearn:sync", onSynced);
      window.clearInterval(interval);
    };
  }, [lang]);

  async function sync() {
    setSyncing(true);
    setMessage(null);
    try {
      const result = await syncOutbox();
      setPending(await pendingCount());
      setMessage(
        lang === "es"
          ? `Sincronizado: ${result.applied} guardados, ${result.conflicts} conflictos.`
          : `Synced: ${result.applied} saved, ${result.conflicts} conflicts.`,
      );
    } catch {
      setMessage(lang === "es" ? "No se pudo sincronizar todavía." : "Could not sync yet.");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="stack" style={{ gap: "0.4rem" }}>
      <p className="tiny muted" role="status">
        <span aria-hidden="true">{online ? "●" : "○"}</span>{" "}
        {online ? (lang === "es" ? "Con conexión" : "Online") : lang === "es" ? "Sin conexión" : "Offline"}
        {pending > 0 ? ` · ${pending} ${lang === "es" ? "pendientes" : "pending"}` : ""}
      </p>
      {pending > 0 && online ? (
        <button type="button" className="btn btn-sm" onClick={sync} disabled={syncing}>
          {syncing
            ? lang === "es"
              ? "Sincronizando…"
              : "Syncing…"
            : lang === "es"
              ? "Sincronizar ahora"
              : "Sync now"}
        </button>
      ) : null}
      {message ? <p className="tiny muted">{message}</p> : null}
    </div>
  );
}
