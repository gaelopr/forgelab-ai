"use client";

import { useState } from "react";
import type { CommunityChallengeRow, CommunityInterestRow } from "@/lib/admin-store";
import type { Lang } from "@/lib/i18n";

function list(value: string): string[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

const VERIFICATION_LABEL: Record<
  CommunityInterestRow["verification"],
  { en: string; es: string }
> = {
  self_reported: { en: "Self-reported", es: "Declarado por ti" },
  platform_validated: { en: "Platform-validated work", es: "Trabajo validado en la plataforma" },
  organization_verified: { en: "Partner feedback recorded", es: "Comentario del socio registrado" },
};

const INTEREST_STATUS: Record<CommunityInterestRow["status"], { en: string; es: string }> = {
  submitted: { en: "Sent", es: "Enviado" },
  accepted: { en: "Accepted by partner", es: "Aceptado por el socio" },
  declined: { en: "Not selected", es: "No seleccionado" },
  completed: { en: "Completed", es: "Completado" },
};

export function CommunityBoard({
  lang,
  matches,
  initialInterests,
  pathTitles,
  skillLabel,
}: {
  lang: Lang;
  matches: { challenge: CommunityChallengeRow; score: number; reasons: { en: string; es: string }[]; cautions: { en: string; es: string }[] }[];
  initialInterests: CommunityInterestRow[];
  pathTitles: Record<string, string>;
  skillLabel: Record<string, string>;
}) {
  const es = lang === "es";
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [interests, setInterests] = useState(initialInterests);

  async function sendInterest(challengeId: string) {
    const message = (messages[challengeId] ?? "").trim();
    if (message.length < 10 || busyId) return;
    setBusyId(challengeId);
    setFeedback((current) => ({ ...current, [challengeId]: "" }));
    try {
      const response = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId, message }),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setFeedback((current) => ({
          ...current,
          [challengeId]: data.error ?? (es ? "No se pudo enviar el interés." : "Could not send your interest."),
        }));
        return;
      }
      setFeedback((current) => ({
        ...current,
        [challengeId]: es
          ? "Interés enviado. El socio revisará tu mensaje. Esto no es una aceptación."
          : "Interest sent. The partner will review your message. This is not acceptance.",
      }));
      setMessages((current) => ({ ...current, [challengeId]: "" }));
      const refresh = await fetch("/api/community");
      if (refresh.ok) {
        const data = (await refresh.json()) as { interests?: CommunityInterestRow[] };
        if (Array.isArray(data.interests)) setInterests(data.interests);
      }
    } catch {
      setFeedback((current) => ({
        ...current,
        [challengeId]: es
          ? "Sin conexión. Necesitas internet para enviar tu interés."
          : "No connection. You need internet to send your interest.",
      }));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="stack-lg">
      <p className="banner">
        {es
          ? "Esta sección es un piloto controlado. Solo mostramos retos de socios verificados. El interés no garantiza participación y no inventamos organizaciones."
          : "This section is a controlled pilot. We show challenges only from verified partners. Interest does not guarantee participation, and we do not invent organizations."}
      </p>

      {matches.length === 0 ? (
        <section className="plate">
          <div className="plate-body stack">
            <h2 style={{ fontSize: "1.35rem" }}>
              {es ? "Aún no hay retos verificados abiertos." : "No verified challenges are open yet."}
            </h2>
            <p className="small muted">
              {es
                ? "Cuando una organización aliada verifique un reto, aparecerá aquí según tus rutas, habilidades y tiempo disponible. Mientras tanto, tus proyectos y tu portafolio siguen funcionando."
                : "When a partner organization verifies a challenge, it will appear here based on your paths, skills and available time. Meanwhile, your projects and portfolio still work."}
            </p>
          </div>
        </section>
      ) : (
        <div className="collection">
          {matches.map(({ challenge, score, reasons, cautions }) => {
            const sent = interests.some((item) => item.challenge_id === challenge.id);
            const paths = list(challenge.paths_json);
            const skills = list(challenge.skills_json);
            return (
              <article className="collection-item" key={challenge.id}>
                <div className="collection-index" aria-hidden="true">
                  {String(score).padStart(2, "0")}
                </div>
                <div className="stack" style={{ minWidth: 0, gap: "0.8rem" }}>
                  <div>
                    <p className="eyebrow">{challenge.organization} · {es ? "Socio verificado" : "Verified partner"}</p>
                    <h2 style={{ fontSize: "1.45rem", marginTop: "0.3rem" }}>{challenge.title}</h2>
                  </div>
                  <p className="small" style={{ maxWidth: "64ch" }}>
                    {es ? challenge.description_es : challenge.description_en}
                  </p>
                  <dl className="def-list">
                    <div>
                      <dt className="eyebrow">{es ? "Entregable" : "Deliverable"}</dt>
                      <dd className="small">{es ? challenge.deliverable_es : challenge.deliverable_en}</dd>
                    </div>
                    <div>
                      <dt className="eyebrow">{es ? "Tiempo" : "Time"}</dt>
                      <dd className="small">
                        ≈ {challenge.hours_per_week} {es ? "horas por semana" : "hours per week"} · {challenge.difficulty}
                      </dd>
                    </div>
                    <div>
                      <dt className="eyebrow">{es ? "Modalidad" : "Setting"}</dt>
                      <dd className="small">{challenge.location_scope === "remote" ? (es ? "A distancia" : "Remote") : es ? "Local (confirma con el socio)" : "Local (confirm with partner)"}</dd>
                    </div>
                  </dl>
                  {paths.length || skills.length ? (
                    <div className="row" style={{ gap: "0.4rem", flexWrap: "wrap" }}>
                      {paths.map((id) => (
                        <span className="badge" key={id}>{pathTitles[id] ?? id}</span>
                      ))}
                      {skills.map((id) => (
                        <span className="badge badge-warm" key={id}>{skillLabel[id] ?? id}</span>
                      ))}
                    </div>
                  ) : null}
                  {reasons.length ? (
                    <ul className="small" style={{ paddingLeft: "1.1rem", display: "grid", gap: "0.25rem" }}>
                      {reasons.map((reason, index) => (
                        <li key={index}>{es ? reason.es : reason.en}</li>
                      ))}
                    </ul>
                  ) : null}
                  <div className="stack" style={{ gap: "0.3rem" }}>
                    <p className="label">{es ? "Qué confirmar" : "What to confirm"}</p>
                    <ul className="small muted" style={{ paddingLeft: "1.1rem", display: "grid", gap: "0.25rem" }}>
                      {cautions.map((caution, index) => (
                        <li key={index}>{es ? caution.es : caution.en}</li>
                      ))}
                    </ul>
                  </div>
                  {sent ? (
                    <p className="banner banner-ok">
                      {es ? "Ya enviaste tu interés. Puedes ver el estado abajo." : "You already sent your interest. See the status below."}
                    </p>
                  ) : (
                    <div className="stack" style={{ gap: "0.45rem" }}>
                      <label className="label" htmlFor={`community-message-${challenge.id}`}>
                        {es ? "Mensaje para el socio (qué puedes aportar y cuándo)" : "Message for the partner (what you can offer and when)"}
                      </label>
                      <textarea
                        id={`community-message-${challenge.id}`}
                        className="textarea"
                        rows={3}
                        maxLength={600}
                        value={messages[challenge.id] ?? ""}
                        onChange={(event) => setMessages((current) => ({ ...current, [challenge.id]: event.target.value }))}
                        placeholder={es ? "Ejemplo: Sé escribir una página web sencilla y tengo 3 horas por semana." : "Example: I can build a simple web page and I have 3 hours a week."}
                      />
                      <div className="row">
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={async () => await sendInterest(challenge.id)}
                          disabled={busyId === challenge.id || (messages[challenge.id] ?? "").trim().length < 10}
                        >
                          {busyId === challenge.id ? (es ? "Enviando…" : "Sending…") : es ? "Enviar interés" : "Send interest"}
                        </button>
                        {feedback[challenge.id] ? (
                          <span className="small muted" role="status">{feedback[challenge.id]}</span>
                        ) : null}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <section>
        <div className="section-head">
          <h2>{es ? "Mis contribuciones comunitarias" : "My community contributions"}</h2>
        </div>
        {interests.length === 0 ? (
          <p className="small muted">{es ? "Aún no tienes contribuciones registradas." : "You do not have any recorded contributions yet."}</p>
        ) : (
          <div className="collection">
            {interests.map((item) => (
              <article className="collection-item" key={item.id}>
                <div className="collection-index" aria-hidden="true">{String(item.id).padStart(2, "0")}</div>
                <div className="stack" style={{ gap: "0.5rem", minWidth: 0 }}>
                  <div className="row" style={{ gap: "0.4rem", flexWrap: "wrap" }}>
                    <span className="badge">{VERIFICATION_LABEL[item.verification][lang]}</span>
                    <span className="badge badge-warm">{INTEREST_STATUS[item.status][lang]}</span>
                  </div>
                  <h3 style={{ fontSize: "1.15rem" }}>{item.challenge_title} · {item.organization}</h3>
                  <p className="small muted">{item.message}</p>
                  {item.org_feedback ? (
                    <p className="small"><strong>{es ? "Comentario del socio:" : "Partner feedback:"}</strong> {item.org_feedback}</p>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
        <p className="tiny muted" style={{ marginTop: "0.6rem", maxWidth: "64ch" }}>
          {es
            ? "Separamos el trabajo declarado por ti, el trabajo validado en la plataforma y los comentarios que registra el personal después de hablar con el socio. No inventamos certificaciones ni experiencias laborales."
            : "We separate work you report, work validated on the platform, and feedback staff record after speaking with the partner. We do not invent certifications or employment experience."}
        </p>
      </section>
    </div>
  );
}
