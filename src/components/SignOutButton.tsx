"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { clearAllLocalData, pendingCount, syncOutbox } from "@/lib/offline";
import type { Lang } from "@/lib/i18n";

/**
 * Sign out safely on a shared device. Pending offline work is sent first.
 * If work is still pending, the learner must confirm before local data is
 * removed. Cached private pages, downloads, notes and drafts are cleared.
 */
export function SignOutButton({
  lang,
  label,
  className = "btn btn-sm",
}: {
  lang: Lang;
  label: string;
  className?: string;
}) {
  const es = lang === "es";
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (navigator.onLine) {
        try {
          await syncOutbox();
        } catch {
          // The pending check below decides what to do next.
        }
      }
      let pending = 0;
      try {
        pending = await pendingCount();
      } catch {
        pending = 0;
      }
      if (pending > 0) {
        const ok = window.confirm(
          es
            ? `Tienes ${pending} cambios sin sincronizar. Si cierras sesión ahora, se borrarán de este dispositivo. ¿Quieres salir de todos modos?`
            : `You have ${pending} unsynced changes. If you sign out now, they will be removed from this device. Do you still want to sign out?`,
        );
        if (!ok) {
          setBusy(false);
          return;
        }
      }
      const response = await fetch("/api/auth/logout", { method: "POST", redirect: "manual" });
      const loggedOut =
        response.ok || response.status === 303 || response.status === 0 || response.type === "opaqueredirect";
      if (!loggedOut) throw new Error("logout failed");
      await clearAllLocalData();
      router.push("/");
      router.refresh();
    } catch {
      setError(
        es
          ? "No se pudo cerrar sesión. Necesitas conexión para cerrar sesión de forma segura."
          : "Could not sign out. You need a connection to sign out safely.",
      );
      setBusy(false);
    }
  }

  return (
    <>
      <button className={className} type="button" onClick={signOut} disabled={busy}>
        {busy ? (es ? "Saliendo…" : "Signing out…") : label}
      </button>
      {error ? (
        <span className="tiny" role="alert" style={{ color: "var(--danger, #9b2c2c)", display: "block", marginTop: "0.4rem" }}>
          {error}
        </span>
      ) : null}
    </>
  );
}
