"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  cacheUrls,
  deleteCachedOfflinePage,
  deleteDownload,
  listDownloads,
  listOutbox,
  pendingCount,
  saveDownload,
  syncLocalDrafts,
  syncOutbox,
  type DownloadRecord,
} from "@/lib/offline";
import { t, type Lang } from "@/lib/i18n";
import { nowMs } from "@/lib/time";

interface ConflictRow {
  id: number;
  milestone_id: string;
  created_at: number;
}

export function OfflineManager({
  lang,
  paths,
  estimates,
  initialConflicts,
}: {
  lang: Lang;
  paths: { id: string; title: string }[];
  estimates: Record<string, number>;
  initialConflicts: ConflictRow[];
}) {
  const [downloads, setDownloads] = useState<DownloadRecord[]>([]);
  const [pending, setPending] = useState(0);
  const [conflicts, setConflicts] = useState<ConflictRow[]>(initialConflicts);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refreshConflicts() {
    try {
      const response = await fetch("/api/offline/conflicts");
      if (!response.ok) return;
      const data = (await response.json()) as { conflicts?: ConflictRow[] };
      setConflicts(data.conflicts ?? []);
    } catch {
      // Keep the last known list if the device is offline.
    }
  }

  function kb(bytes: number) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  const refresh = useCallback(async () => {
    try {
      setDownloads(await listDownloads());
      setPending((await listOutbox()).length);
    } catch {
      setError(
        lang === "es"
          ? "Este navegador no permite almacenamiento local."
          : "This browser does not allow local storage.",
      );
    }
  }, [lang]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [saved, outbox] = await Promise.all([listDownloads(), listOutbox()]);
        if (!active) return;
        setDownloads(saved);
        setPending(outbox.length);
      } catch {
        if (active) {
          setError(
            lang === "es"
              ? "Este navegador no permite almacenamiento local."
              : "This browser does not allow local storage.",
          );
        }
      }
    })();
    const onSync = () => {
      refresh().catch(() => undefined);
      refreshConflicts().catch(() => undefined);
    };
    const onOutbox = () => {
      pendingCount().then((count) => active && setPending(count)).catch(() => undefined);
    };
    window.addEventListener("openlearn:sync", onSync);
    window.addEventListener("openlearn:outbox", onOutbox);
    window.addEventListener("online", onSync);
    return () => {
      active = false;
      window.removeEventListener("openlearn:sync", onSync);
      window.removeEventListener("openlearn:outbox", onOutbox);
      window.removeEventListener("online", onSync);
    };
  }, [lang, refresh]);

  async function download(pathId: string, title: string) {
    setBusy(pathId);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/content/${pathId}`);
      if (!response.ok) throw new Error("failed");
      const payload = (await response.json()) as { path?: { id?: string } };
      if (!payload.path || payload.path.id !== pathId) throw new Error("invalid payload");
      const size = new Blob([JSON.stringify(payload)]).size;
      await saveDownload({ pathId, title, size, downloadedAt: nowMs(), payload });
      const pagesCached = await cacheUrls(["/offline", `/offline/read/${pathId}`]);
      setMessage(
        pagesCached
          ? lang === "es"
            ? `"${title}" está disponible sin conexión.`
            : `"${title}" is available offline.`
          : lang === "es"
            ? `"${title}" se guardó, pero este navegador no pudo guardar la página de lectura. Descarga los datos de nuevo o abre la ruta con conexión antes de irte.`
            : `"${title}" was saved, but this browser could not save the reader page. Try the download again or open the path online before you go offline.`,
      );
      await refresh();
    } catch {
      setError(
        lang === "es"
          ? "No se pudo descargar. Revisa tu conexión e intenta de nuevo."
          : "Could not download. Check your connection and try again.",
      );
    } finally {
      setBusy(null);
    }
  }

  async function remove(pathId: string) {
    await deleteDownload(pathId);
    await deleteCachedOfflinePage(pathId);
    await refresh();
  }

  async function sync() {
    setBusy("sync");
    setError(null);
    try {
      const result = await syncOutbox();
      const draftResult = await syncLocalDrafts();
      setMessage(
        lang === "es"
          ? `Sincronizado: ${result.applied} guardados, ${result.conflicts} conflictos, ${result.failed} fallidos, ${draftResult.synced} borradores.`
          : `Synced: ${result.applied} saved, ${result.conflicts} conflicts, ${result.failed} failed, ${draftResult.synced} drafts.`,
      );
      await refresh();
      await refreshConflicts();
    } catch {
      setError(lang === "es" ? "No se pudo sincronizar." : "Could not sync.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="stack-lg">
      {message ? <p className="banner banner-ok" role="status">{message}</p> : null}
      {error ? <p className="banner banner-danger" role="alert">{error}</p> : null}

      <section className="plate">
        <div className="plate-head">
          <span className="eyebrow">{t(lang, "offline.pending")}</span>
          <span className="badge">{pending}</span>
        </div>
        <div className="plate-body row-between">
          <p className="small muted" style={{ maxWidth: "42ch" }}>
            {lang === "es"
              ? "El progreso guardado sin conexión se envía cuando vuelves a estar en línea."
              : "Progress saved offline is sent when you are back online."}
          </p>
          <div className="row">
            <button className="btn btn-sm btn-quiet" type="button" onClick={refresh}>
              {lang === "es" ? "Actualizar" : "Refresh"}
            </button>
            <button className="btn btn-sm btn-primary" type="button" onClick={sync} disabled={busy === "sync" || pending === 0}>
              {busy === "sync" ? t(lang, "status.syncing") : t(lang, "offline.syncNow")}
            </button>
          </div>
        </div>
      </section>

      <section>
        <div className="section-head">
          <div>
            <p className="eyebrow">{t(lang, "offline.title")}</p>
            <h2 style={{ marginTop: "0.35rem" }}>
              {lang === "es" ? "Rutas en este dispositivo" : "Paths on this device"}
            </h2>
          </div>
          <span className="badge">
            {downloads.length} {lang === "es" ? "guardadas" : "saved"}
          </span>
        </div>

        <div style={{ borderTop: "1px solid var(--rule-strong)" }}>
          {paths.map((path) => {
            const record = downloads.find((item) => item.pathId === path.id);
            return (
              <div
                key={path.id}
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  gap: "0.75rem 1.5rem",
                  padding: "0.95rem 0",
                  borderBottom: "1px solid var(--rule)",
                }}
              >
                <div className="stack" style={{ gap: "0.25rem" }}>
                  <p style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem" }}>{path.title}</p>
                  <div className="row" style={{ gap: "0.35rem" }}>
                    <span className={`badge ${record ? "badge-ok" : ""}`}>
                      {record
                        ? `${t(lang, "offline.downloaded")} · ${kb(record.size)}`
                        : `${lang === "es" ? "Necesita internet" : "Needs internet"} · ≈ ${kb(estimates[path.id] ?? 0)}`}
                    </span>
                    {record ? (
                      <span className="badge">{lang === "es" ? "Sincronizado" : "Synced"}</span>
                    ) : (
                      <span className="tiny muted">
                        {lang === "es" ? "Tamaño estimado antes de descargar" : "Estimated size before download"}
                      </span>
                    )}
                  </div>
                </div>
                <div className="row">
                  {record ? (
                    <>
                      <Link
                        className="btn btn-sm btn-quiet"
                        href={`/offline/read/${path.id}`}
                        aria-label={`${t(lang, "offline.openReader")}: ${path.title}`}
                      >
                        {t(lang, "offline.openReader")} →
                      </Link>
                      <button
                        className="btn btn-sm btn-quiet"
                        type="button"
                        onClick={async () => await remove(path.id)}
                        aria-label={`${t(lang, "offline.delete")}: ${path.title}`}
                      >
                        {t(lang, "offline.delete")}
                      </button>
                    </>
                  ) : (
                    <button
                      className="btn btn-sm btn-primary"
                      type="button"
                      onClick={async () => await download(path.id, path.title)}
                      disabled={busy === path.id}
                      aria-label={`${t(lang, "offline.download")}: ${path.title}`}
                    >
                      {busy === path.id ? t(lang, "common.loading") : t(lang, "offline.download")} ↓
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {conflicts.length > 0 ? (
        <section className="plate">
          <div className="plate-head">
            <span className="eyebrow">{lang === "es" ? "Cambios conservados" : "Preserved changes"}</span>
            <span className="badge badge-warm">{conflicts.length}</span>
          </div>
          <div className="plate-body stack" style={{ gap: "0.5rem" }}>
            <p className="small muted">
              {lang === "es"
                ? "Cuando un cambio local era más antiguo que el servidor, guardamos el servidor y conservamos tu copia local aquí. No borramos trabajo en silencio."
                : "When a local change was older than the server, we kept the server copy and preserved your local copy here. We do not silently discard work."}
            </p>
            <ul className="small" style={{ paddingLeft: "1.1rem", display: "grid", gap: "0.25rem" }}>
              {conflicts.slice(0, 8).map((conflict) => (
                <li key={conflict.id}>
                  {conflict.milestone_id} · {new Date(conflict.created_at).toISOString().slice(0, 10)}
                </li>
              ))}
            </ul>
            <p className="tiny muted">
              {lang === "es"
                ? "Tu copia local está en el archivo de datos de exportación y en la base de datos de conflictos."
                : "Your local copy is in the data export and in the conflict store."}
            </p>
          </div>
        </section>
      ) : null}

      <p className="tiny muted">
        {lang === "es"
          ? "El acompañante con IA necesita internet. Las lecciones descargadas, las pistas y tus notas no."
          : "The AI companion needs internet. Downloaded lessons, hints and your notes do not."}
      </p>
    </div>
  );
}
