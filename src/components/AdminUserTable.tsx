"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@/lib/db";
import { formatDate, t, type Lang } from "@/lib/i18n";

export function AdminUserTable({ users, currentUserId, lang }: { users: User[]; currentUserId: string; lang: Lang }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function act(userId: string, action: "role" | "delete", role?: string) {
    if (action === "delete" && !window.confirm(lang === "es" ? "¿Borrar este usuario y todos sus datos?" : "Delete this user and all their data?")) {
      return;
    }
    setBusy(userId);
    setError(null);
    try {
      const response = await fetch("/api/admin/user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action, role }),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Action failed.");
        return;
      }
      router.refresh();
    } catch {
      setError(lang === "es" ? "No se pudo completar la acción." : "Could not complete the action.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="stack">
      {error ? <p className="banner banner-danger" role="alert">{error}</p> : null}
      <div className="table-wrap">
        <table className="table-stack">
          <thead>
            <tr>
              <th scope="col">{t(lang, "common.name")}</th>
              <th scope="col">{t(lang, "settings.role")}</th>
              <th scope="col">{lang === "es" ? "Creado" : "Created"}</th>
              <th scope="col"><span className="sr-only">{t(lang, "settings.delete")}</span></th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <th scope="row" style={{ background: "transparent", textTransform: "none", letterSpacing: 0, color: "var(--ink)" }}>
                  {user.name}
                  <span className="hint" style={{ display: "block", fontWeight: 400 }}>{user.email}</span>
                </th>
                <td data-label={t(lang, "settings.role")}>
                  <label className="sr-only" htmlFor={`role-${user.id}`}>
                    {t(lang, "settings.role")} {user.name}
                  </label>
                  <select
                    className="select"
                    id={`role-${user.id}`}
                    value={user.role}
                    disabled={user.id === currentUserId || busy === user.id}
                    onChange={async (event) => await act(user.id, "role", event.target.value)}
                  >
                    <option value="student">student</option>
                    <option value="educator">educator</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
                <td className="small muted" data-label={lang === "es" ? "Creado" : "Created"}>{formatDate(user.created_at, lang)}</td>
                <td>
                  <button
                    className="btn btn-sm"
                    type="button"
                    onClick={async () => await act(user.id, "delete")}
                    disabled={user.id === currentUserId || busy === user.id}
                    aria-label={`${t(lang, "admin.deleteUser")}: ${user.name}`}
                  >
                    {t(lang, "admin.deleteUser")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
