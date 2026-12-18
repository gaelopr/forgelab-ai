"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Plus, Users } from "lucide-react";
import type { Lang } from "@/lib/i18n";

interface CircleSummary {
  id: string;
  name: string;
  topic: string;
  invite_code: string;
  created_by: string;
  member_count: number;
}

export function CirclesHome({
  lang,
  circles,
  userId,
}: {
  lang: Lang;
  circles: CircleSummary[];
  userId: string;
}) {
  const es = lang === "es";
  const router = useRouter();
  const [name, setName] = useState("");
  const [topic, setTopic] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"create" | "join" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setNotice(null);
    setBusy("create");
    try {
      const response = await fetch("/api/circles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", name, topic }),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string; circleId?: string };
      if (!response.ok || !data.ok) {
        setError(data.error ?? (es ? "No se pudo crear el círculo." : "Could not create the circle."));
        return;
      }
      setNotice(es ? "Círculo creado. Comparte el código solo con personas de confianza." : "Circle created. Share the code only with people you trust.");
      setName("");
      setTopic("");
      router.refresh();
    } catch {
      setError(es ? "Sin conexión. Los círculos necesitan internet." : "No connection. Circles need internet.");
    } finally {
      setBusy(null);
    }
  }

  async function join(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setNotice(null);
    setBusy("join");
    try {
      const response = await fetch("/api/circles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "join", code }),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string; circleId?: string };
      if (!response.ok || !data.ok) {
        setError(data.error ?? (es ? "No se pudo entrar al círculo." : "Could not join the circle."));
        return;
      }
      setCode("");
      if (data.circleId) router.push(`/circles/${data.circleId}`);
    } catch {
      setError(es ? "Sin conexión. Los círculos necesitan internet." : "No connection. Circles need internet.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="stack-lg">
      <p className="banner">
        {es
          ? "Los círculos son privados y opcionales: máximo 8 personas, acceso solo con código de invitación, nombres abreviados y sin datos de contacto. Puedes reportar un mensaje y salir cuando quieras."
          : "Circles are private and optional: up to 8 people, invite-code access only, shortened names and no contact details. You can report a post and leave at any time."}
      </p>

      {error ? <p className="banner banner-danger" role="alert">{error}</p> : null}
      {notice ? <p className="banner" role="status">{notice}</p> : null}

      <div className="circles-layout">
        <section className="stack">
          <div className="row" style={{ gap: "0.5rem" }}>
            <Users size={20} aria-hidden="true" style={{ color: "var(--forest)" }} />
            <h2 style={{ fontSize: "1.4rem" }}>{es ? "Tus círculos" : "Your circles"}</h2>
          </div>
          {circles.length === 0 ? (
            <section className="plate">
              <div className="plate-body stack">
                <p className="small muted">
                  {es
                    ? "Todavía no estás en ningún círculo. Crea uno para estudiar con un grupo pequeño o entra con un código de invitación."
                    : "You are not in a circle yet. Create one to study with a small group or join with an invite code."}
                </p>
              </div>
            </section>
          ) : (
            <div className="circle-list">
              {circles.map((circle) => (
                <article className="circle-card" key={circle.id}>
                  <div className="row-between" style={{ alignItems: "flex-start", gap: "0.75rem" }}>
                    <div>
                      <h3 style={{ fontSize: "1.15rem" }}>{circle.name}</h3>
                      <p className="small muted">{circle.topic}</p>
                    </div>
                    <span className="badge">{circle.member_count} / 8</span>
                  </div>
                  <p className="tiny muted" style={{ marginTop: "0.5rem" }}>
                    {es ? "Código de invitación: " : "Invite code: "}
                    <strong className="mono" style={{ letterSpacing: "0.08em" }}>{circle.invite_code}</strong>
                    {circle.created_by === userId ? (es ? " · Eres el organizador" : " · You are the organizer") : ""}
                  </p>
                  <div style={{ marginTop: "0.7rem" }}>
                    <Link className="btn btn-sm btn-primary" href={`/circles/${circle.id}`}>
                      {es ? "Entrar al círculo" : "Open circle"} <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className="dash-aside stack">
          <section className="aside-card">
            <h2 style={{ fontSize: "1.05rem" }}>{es ? "Crear un círculo" : "Create a circle"}</h2>
            <form className="stack" onSubmit={create} style={{ marginTop: "0.65rem", gap: "0.65rem" }}>
              <div className="field">
                <label className="label" htmlFor="circle-name">{es ? "Nombre del círculo" : "Circle name"}</label>
                <input
                  className="input"
                  id="circle-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={60}
                  placeholder={es ? "Estudio de matemáticas" : "Maths study group"}
                  required
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="circle-topic">{es ? "Tema de estudio" : "Study topic"}</label>
                <input
                  className="input"
                  id="circle-topic"
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  maxLength={80}
                  placeholder={es ? "Fracciones y porcentajes" : "Fractions and percentages"}
                  required
                />
              </div>
              <p className="tiny muted">
                {es
                  ? "No incluyas nombres completos, correos, teléfonos ni enlaces personales."
                  : "Do not include full names, email addresses, phone numbers or personal links."}
              </p>
              <button className="btn btn-primary" type="submit" disabled={busy !== null}>
                <Plus size={15} aria-hidden="true" />
                {busy === "create" ? es ? "Creando…" : "Creating…" : es ? "Crear círculo" : "Create circle"}
              </button>
            </form>
          </section>

          <section className="aside-card">
            <h2 style={{ fontSize: "1.05rem" }}>{es ? "Entrar con un código" : "Join with a code"}</h2>
            <form className="stack" onSubmit={join} style={{ marginTop: "0.65rem", gap: "0.65rem" }}>
              <div className="field">
                <label className="label" htmlFor="circle-code">{es ? "Código de invitación" : "Invite code"}</label>
                <input
                  className="input mono"
                  id="circle-code"
                  value={code}
                  onChange={(event) => setCode(event.target.value.toUpperCase())}
                  maxLength={20}
                  autoCapitalize="characters"
                  placeholder="ABC123"
                  required
                />
              </div>
              <button className="btn" type="submit" disabled={busy !== null}>
                {busy === "join" ? es ? "Entrando…" : "Joining…" : es ? "Entrar al círculo" : "Join circle"}
              </button>
            </form>
          </section>
        </aside>
      </div>
    </div>
  );
}
