"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Flag, Send, ShieldCheck, Users } from "lucide-react";
import type { Lang } from "@/lib/i18n";

interface CirclePost {
  id: number;
  kind: string;
  body: string;
  created_at: number;
  user_id: string;
  author: string;
}

interface CircleGoal {
  id: string;
  user_id: string;
  title: string;
  progress: number;
  updated_at: number;
}

const POST_KINDS: { id: string; en: string; es: string }[] = [
  { id: "checkin", en: "Study check-in", es: "Avance de estudio" },
  { id: "discussion", en: "Discussion question", es: "Pregunta de discusión" },
  { id: "peer_feedback", en: "Peer feedback request", es: "Pedir comentarios" },
  { id: "group_challenge", en: "Group challenge", es: "Reto del grupo" },
];

export function CircleRoom({
  circle,
  members,
  initialPosts,
  initialGoals,
  currentUserId,
  lang,
}: {
  circle: { id: string; name: string; topic: string; invite_code: string; created_by: string; member_count: number };
  members: { name: string; role: string; joined_at: number }[];
  initialPosts: CirclePost[];
  initialGoals: CircleGoal[];
  currentUserId: string;
  lang: Lang;
}) {
  const es = lang === "es";
  const router = useRouter();
  const posts = initialPosts;
  const goals = initialGoals;
  const [kind, setKind] = useState("checkin");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reportPost, setReportPost] = useState<number | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [goalTitle, setGoalTitle] = useState("");
  const [goalProgress, setGoalProgress] = useState(0);
  const [goalId, setGoalId] = useState<string | undefined>(undefined);

  const isOwner = circle.created_by === currentUserId;

  async function action(payload: Record<string, unknown>): Promise<{ ok: boolean; error?: string }> {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/circles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string; deleted?: boolean };
      if (!response.ok || !data.ok) {
        const message = data.error ?? (es ? "No se pudo completar la acción." : "Could not complete the action.");
        setError(message);
        setBusy(false);
        return { ok: false, error: message };
      }
      setBusy(false);
      return { ok: true };
    } catch {
      const message = es ? "Sin conexión. Los círculos necesitan internet." : "No connection. Circles need internet.";
      setError(message);
      setBusy(false);
      return { ok: false, error: message };
    }
  }

  async function submitPost(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = await action({ action: "post", circleId: circle.id, kind, body });
    if (result.ok) {
      setBody("");
      setNotice(es ? "Mensaje publicado en el círculo." : "Post shared with the circle.");
      router.refresh();
    }
  }

  async function sendReport(postId: number) {
    const result = await action({ action: "report", circleId: circle.id, postId, reason: reportReason });
    if (result.ok) {
      setReportPost(null);
      setReportReason("");
      setNotice(
        es
          ? "Reporte guardado. El equipo lo revisa manualmente; no ocultamos el mensaje automáticamente."
          : "Report saved. A person reviews it manually; we do not hide the post automatically.",
      );
    }
  }

  async function saveGoal(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = await action({
      action: "goal",
      circleId: circle.id,
      id: goalId,
      title: goalTitle,
      progress: goalProgress,
    });
    if (result.ok) {
      setGoalTitle("");
      setGoalProgress(0);
      setGoalId(undefined);
      setNotice(es ? "Meta guardada." : "Goal saved.");
      router.refresh();
    }
  }

  async function leave() {
    const message = isOwner
      ? es
        ? "Como organizador, cerrar el círculo elimina el círculo, sus mensajes y sus metas para todos. ¿Continuar?"
        : "As the organizer, closing the circle deletes the circle, its posts and its goals for everyone. Continue?"
      : es
        ? "¿Salir de este círculo? Dejarás de ver sus mensajes."
        : "Leave this circle? You will no longer see its posts.";
    if (!window.confirm(message)) return;
    const result = await action({ action: "leave", circleId: circle.id });
    if (result.ok) {
      router.push("/circles");
      router.refresh();
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(circle.invite_code);
      setNotice(es ? "Código copiado." : "Code copied.");
    } catch {
      setNotice(es ? "No se pudo copiar. Selecciona el código manualmente." : "Could not copy. Select the code manually.");
    }
  }

  const kindLabel = (id: string) => {
    const found = POST_KINDS.find((item) => item.id === id);
    return found ? (es ? found.es : found.en) : id;
  };

  return (
    <div className="stack-lg">
      <section className="circle-header plate">
        <div className="plate-body stack" style={{ gap: "0.7rem" }}>
          <div className="row-between" style={{ flexWrap: "wrap", gap: "0.75rem", alignItems: "flex-start" }}>
            <div>
              <p className="eyebrow">{es ? "Círculo privado" : "Private circle"}</p>
              <h1 style={{ fontSize: "clamp(1.7rem, 3.4vw, 2.4rem)", marginTop: "0.3rem" }}>{circle.name}</h1>
              <p className="small muted" style={{ marginTop: "0.3rem" }}>{circle.topic}</p>
            </div>
            <div className="row" style={{ gap: "0.5rem", flexWrap: "wrap" }}>
              <span className="badge">
                <Users size={13} aria-hidden="true" style={{ verticalAlign: "-2px", marginRight: "0.25rem" }} />
                {circle.member_count} / 8
              </span>
              <button type="button" className="btn btn-sm btn-quiet" onClick={leave} disabled={busy}>
                {isOwner ? es ? "Cerrar círculo" : "Close circle" : es ? "Salir del círculo" : "Leave circle"}
              </button>
            </div>
          </div>
          <div className="row" style={{ gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
            <span className="small muted">{es ? "Código de invitación:" : "Invite code:"}</span>
            <span className="mono" style={{ fontWeight: 700, letterSpacing: "0.1em" }}>{circle.invite_code}</span>
            <button type="button" className="btn btn-sm" onClick={copyCode}>{es ? "Copiar código" : "Copy code"}</button>
          </div>
          <p className="tiny muted">
            {es
              ? "Comparte el código solo con personas de confianza. Los mensajes no son públicos, pero cualquier miembro puede reportar un mensaje."
              : "Share the code only with people you trust. Posts are not public, but any member can report a post."}
          </p>
        </div>
      </section>

      <p className="banner">
        <ShieldCheck size={15} aria-hidden="true" style={{ verticalAlign: "-2px", marginRight: "0.35rem" }} />
        {es
          ? "Privacidad y seguridad: mostramos solo tu nombre y la inicial de tu apellido. No se permiten correos, teléfonos ni enlaces. No hay mensajes privados ni búsqueda pública de círculos."
          : "Privacy and safety: we show only your first name and last initial. Email addresses, phone numbers and links are not allowed. There are no private messages and no public circle search."}
      </p>

      {error ? <p className="banner banner-danger" role="alert">{error}</p> : null}
      {notice ? <p className="banner" role="status">{notice}</p> : null}

      <div className="dash-layout">
        <div className="stack-lg" style={{ minWidth: 0 }}>
          <section className="plate">
            <div className="plate-body stack" style={{ gap: "0.7rem" }}>
              <h2 style={{ fontSize: "1.25rem" }}>{es ? "Compartir con el círculo" : "Share with the circle"}</h2>
              <form className="stack" onSubmit={submitPost} style={{ gap: "0.65rem" }}>
                <div className="field">
                  <label className="label" htmlFor="circle-kind">{es ? "Tipo de mensaje" : "Post type"}</label>
                  <select className="select" id="circle-kind" value={kind} onChange={(event) => setKind(event.target.value)}>
                    {POST_KINDS.map((item) => (
                      <option key={item.id} value={item.id}>{es ? item.es : item.en}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label className="label" htmlFor="circle-body">{es ? "Mensaje" : "Message"}</label>
                  <textarea
                    className="textarea"
                    id="circle-body"
                    rows={3}
                    value={body}
                    onChange={(event) => setBody(event.target.value)}
                    maxLength={600}
                    placeholder={
                      es
                        ? "Comparte un avance, una pregunta o un reto. Sin datos de contacto."
                        : "Share a check-in, a question or a challenge. No contact details."
                    }
                    required
                  />
                </div>
                <div className="row">
                  <button className="btn btn-primary" type="submit" disabled={busy || body.trim().length < 2}>
                    <Send size={15} aria-hidden="true" /> {es ? "Publicar en el círculo" : "Post to circle"}
                  </button>
                </div>
              </form>
            </div>
          </section>

          <section className="stack">
            <h2 style={{ fontSize: "1.25rem" }}>{es ? "Mensajes del círculo" : "Circle posts"}</h2>
            {posts.length === 0 ? (
              <section className="plate">
                <div className="plate-body">
                  <p className="small muted">
                    {es
                      ? "Todavía no hay mensajes. Escribe un saludo, una pregunta o pide comentarios sobre tu proyecto."
                      : "There are no posts yet. Say hello, ask a question or ask for feedback on your project."}
                  </p>
                </div>
              </section>
            ) : (
              <ul className="circle-posts">
                {posts.map((post) => (
                  <li key={post.id} className="circle-post">
                    <div className="row-between" style={{ gap: "0.5rem", flexWrap: "wrap" }}>
                      <p className="small">
                        <strong>{post.author}</strong> · <span className="badge">{kindLabel(post.kind)}</span>
                      </p>
                      <span className="tiny muted">
                        {new Intl.DateTimeFormat(es ? "es-ES" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(post.created_at))}
                      </span>
                    </div>
                    <p className="small" style={{ marginTop: "0.45rem", whiteSpace: "pre-wrap" }}>{post.body}</p>
                    <div style={{ marginTop: "0.45rem" }}>
                      {reportPost === post.id ? (
                        <div className="stack" style={{ gap: "0.4rem" }}>
                          <label className="sr-only" htmlFor={`report-${post.id}`}>{es ? "Motivo del reporte" : "Report reason"}</label>
                          <input
                            className="input"
                            id={`report-${post.id}`}
                            value={reportReason}
                            onChange={(event) => setReportReason(event.target.value)}
                            placeholder={es ? "Explica brevemente el problema" : "Briefly explain the problem"}
                            maxLength={300}
                          />
                          <div className="row">
                            <button type="button" className="btn btn-sm btn-primary" disabled={busy || reportReason.trim().length < 3} onClick={async () => await sendReport(post.id)}>
                              {es ? "Enviar reporte" : "Send report"}
                            </button>
                            <button type="button" className="btn btn-sm btn-quiet" onClick={() => { setReportPost(null); setReportReason(""); }}>
                              {es ? "Cancelar" : "Cancel"}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button type="button" className="btn btn-sm btn-quiet" onClick={() => { setReportPost(post.id); setReportReason(""); }}>
                          <Flag size={13} aria-hidden="true" /> {es ? "Reportar" : "Report"}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="dash-aside stack">
          <section className="aside-card">
            <h2 style={{ fontSize: "1.05rem" }}>{es ? "Metas compartidas" : "Shared goals"}</h2>
            {goals.length === 0 ? (
              <p className="small muted" style={{ marginTop: "0.5rem" }}>
                {es ? "Aún no hay metas. Añade una pequeña para esta semana." : "No goals yet. Add a small one for this week."}
              </p>
            ) : (
              <ul className="circle-goal-list">
                {goals.map((goal) => (
                  <li key={goal.id}>
                    <div className="row-between" style={{ gap: "0.5rem" }}>
                      <span className="small" style={{ fontWeight: 600 }}>{goal.title}</span>
                      <span className="tiny muted">{goal.progress}%</span>
                    </div>
                    <div className="progress-track" aria-hidden="true" style={{ marginTop: "0.3rem" }}>
                      <span style={{ width: `${goal.progress}%` }} />
                    </div>
                    {goal.user_id === currentUserId ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-quiet"
                        style={{ marginTop: "0.35rem" }}
                        onClick={() => {
                          setGoalId(goal.id);
                          setGoalTitle(goal.title);
                          setGoalProgress(goal.progress);
                        }}
                      >
                        {es ? "Editar mi meta" : "Edit my goal"}
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            <form className="stack" onSubmit={saveGoal} style={{ marginTop: "0.8rem", gap: "0.55rem" }}>
              <div className="field">
                <label className="label" htmlFor="goal-title">{es ? "Mi meta" : "My goal"}</label>
                <input
                  className="input"
                  id="goal-title"
                  value={goalTitle}
                  onChange={(event) => setGoalTitle(event.target.value)}
                  maxLength={120}
                  placeholder={es ? "Terminar 2 lecciones" : "Finish 2 lessons"}
                  required
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="goal-progress">{es ? "Progreso" : "Progress"}: {goalProgress}%</label>
                <input
                  id="goal-progress"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={goalProgress}
                  onChange={(event) => setGoalProgress(Number(event.target.value))}
                  style={{ width: "100%", minHeight: "44px" }}
                />
              </div>
              <div className="row" style={{ gap: "0.4rem", flexWrap: "wrap" }}>
                <button className="btn btn-sm btn-primary" type="submit" disabled={busy || goalTitle.trim().length < 3}>
                  {goalId ? es ? "Actualizar meta" : "Update goal" : es ? "Añadir meta" : "Add goal"}
                </button>
                {goalId ? (
                  <button type="button" className="btn btn-sm btn-quiet" onClick={() => { setGoalId(undefined); setGoalTitle(""); setGoalProgress(0); }}>
                    {es ? "Cancelar" : "Cancel"}
                  </button>
                ) : null}
              </div>
              <p className="tiny muted">
                {es ? "Solo tú puedes editar tus metas. Las metas no se usan para comparar personas." : "Only you can edit your goals. Goals are not used to compare people."}
              </p>
            </form>
          </section>

          <section className="aside-card">
            <h2 style={{ fontSize: "1.05rem" }}>{es ? "Miembros" : "Members"}</h2>
            <ul className="member-list">
              {members.map((member, index) => (
                <li key={`${member.name}-${index}`}>
                  <span className="small">{member.role === "owner" ? `${member.name}` : member.name}</span>
                  {member.role === "owner" ? <span className="badge">{es ? "Organizador" : "Organizer"}</span> : null}
                </li>
              ))}
            </ul>
            <p className="tiny muted" style={{ marginTop: "0.55rem" }}>
              {es
                ? "Mostramos el nombre y la inicial del apellido. No mostramos correos ni perfiles públicos."
                : "We show the first name and last initial. We do not show email addresses or public profiles."}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
