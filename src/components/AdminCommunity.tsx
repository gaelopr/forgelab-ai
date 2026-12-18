"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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

function ChallengeForm({
  challenge,
  lang,
  pathOptions,
}: {
  challenge?: CommunityChallengeRow;
  lang: Lang;
  pathOptions: { id: string; title: string }[];
}) {
  const es = lang === "es";
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const selectedPaths = list(challenge?.paths_json ?? "[]");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage(null);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/admin/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_challenge",
          id: form.get("id"),
          title: form.get("title"),
          organization: form.get("organization"),
          descriptionEn: form.get("descriptionEn"),
          descriptionEs: form.get("descriptionEs"),
          deliverableEn: form.get("deliverableEn"),
          deliverableEs: form.get("deliverableEs"),
          skills: form.get("skills"),
          pathIds: form.getAll("pathIds"),
          difficulty: form.get("difficulty"),
          hoursPerWeek: form.get("hoursPerWeek"),
          locationScope: form.get("locationScope"),
          status: form.get("status"),
          verifiedPartner: form.get("verifiedPartner") === "on",
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setMessage(data.error ?? (es ? "No se pudo guardar el reto." : "Could not save the challenge."));
        return;
      }
      setMessage(es ? "Reto guardado." : "Challenge saved.");
      router.refresh();
    } catch {
      setMessage(es ? "Sin conexión." : "No connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="stack" style={{ gap: "0.7rem" }} onSubmit={submit}>
      <input type="hidden" name="id" value={challenge?.id ?? ""} />
      <div className="filter-bar">
        <div className="field">
          <label className="label" htmlFor={`ch-${challenge?.id ?? "new"}-title`}>{es ? "Título" : "Title"}</label>
          <input className="input" id={`ch-${challenge?.id ?? "new"}-title`} name="title" required maxLength={160} defaultValue={challenge?.title ?? ""} />
        </div>
        <div className="field">
          <label className="label" htmlFor={`ch-${challenge?.id ?? "new"}-org`}>{es ? "Organización socia" : "Partner organization"}</label>
          <input className="input" id={`ch-${challenge?.id ?? "new"}-org`} name="organization" required maxLength={160} defaultValue={challenge?.organization ?? ""} />
        </div>
        <div className="field">
          <label className="label" htmlFor={`ch-${challenge?.id ?? "new"}-status`}>{es ? "Estado" : "Status"}</label>
          <select className="select" id={`ch-${challenge?.id ?? "new"}-status`} name="status" defaultValue={challenge?.status ?? "draft"}>
            <option value="draft">{es ? "Borrador" : "Draft"}</option>
            <option value="published">{es ? "Publicado" : "Published"}</option>
            <option value="archived">{es ? "Archivado" : "Archived"}</option>
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor={`ch-${challenge?.id ?? "new"}-diff`}>{es ? "Dificultad" : "Difficulty"}</label>
          <select className="select" id={`ch-${challenge?.id ?? "new"}-diff`} name="difficulty" defaultValue={challenge?.difficulty ?? "beginner"}>
            <option value="foundation">foundation</option>
            <option value="beginner">beginner</option>
            <option value="intermediate">intermediate</option>
            <option value="advanced">advanced</option>
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor={`ch-${challenge?.id ?? "new"}-hours`}>{es ? "Horas por semana" : "Hours per week"}</label>
          <input className="input" id={`ch-${challenge?.id ?? "new"}-hours`} name="hoursPerWeek" type="number" min={1} max={40} defaultValue={challenge?.hours_per_week ?? 2} />
        </div>
        <div className="field">
          <label className="label" htmlFor={`ch-${challenge?.id ?? "new"}-scope`}>{es ? "Modalidad" : "Setting"}</label>
          <select className="select" id={`ch-${challenge?.id ?? "new"}-scope`} name="locationScope" defaultValue={challenge?.location_scope ?? "remote"}>
            <option value="remote">{es ? "A distancia" : "Remote"}</option>
            <option value="local">{es ? "Local" : "Local"}</option>
          </select>
        </div>
      </div>
      <div className="split">
        <div className="field">
          <label className="label" htmlFor={`ch-${challenge?.id ?? "new"}-descEn`}>Description (EN)</label>
          <textarea className="textarea" id={`ch-${challenge?.id ?? "new"}-descEn`} name="descriptionEn" rows={3} required maxLength={2000} defaultValue={challenge?.description_en ?? ""} />
        </div>
        <div className="field">
          <label className="label" htmlFor={`ch-${challenge?.id ?? "new"}-descEs`}>Descripción (ES)</label>
          <textarea className="textarea" id={`ch-${challenge?.id ?? "new"}-descEs`} name="descriptionEs" rows={3} required maxLength={2000} defaultValue={challenge?.description_es ?? ""} />
        </div>
        <div className="field">
          <label className="label" htmlFor={`ch-${challenge?.id ?? "new"}-delEn`}>Deliverable (EN)</label>
          <input className="input" id={`ch-${challenge?.id ?? "new"}-delEn`} name="deliverableEn" required maxLength={500} defaultValue={challenge?.deliverable_en ?? ""} />
        </div>
        <div className="field">
          <label className="label" htmlFor={`ch-${challenge?.id ?? "new"}-delEs`}>Entregable (ES)</label>
          <input className="input" id={`ch-${challenge?.id ?? "new"}-delEs`} name="deliverableEs" required maxLength={500} defaultValue={challenge?.deliverable_es ?? ""} />
        </div>
      </div>
      <div className="field">
        <label className="label" htmlFor={`ch-${challenge?.id ?? "new"}-skills`}>{es ? "Habilidades (separadas por coma)" : "Skills (comma separated)"}</label>
        <input className="input" id={`ch-${challenge?.id ?? "new"}-skills`} name="skills" defaultValue={list(challenge?.skills_json ?? "[]").join(", ")} placeholder="fin-budget, fin-percent" />
      </div>
      <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="label">{es ? "Rutas relacionadas" : "Related learning paths"}</legend>
        <div className="row" style={{ flexWrap: "wrap", gap: "0.8rem" }}>
          {pathOptions.map((path) => (
            <label key={path.id} className="small" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", minHeight: "44px" }}>
              <input type="checkbox" name="pathIds" value={path.id} defaultChecked={selectedPaths.includes(path.id)} /> {path.title}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="small" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", minHeight: "44px" }}>
        <input type="checkbox" name="verifiedPartner" defaultChecked={Boolean(challenge?.verified_partner)} /> {es ? "El socio está verificado por el equipo del piloto" : "The partner is verified by the pilot team"}
      </label>
      <p className="tiny muted">
        {es
          ? "No puedes publicar un reto sin un socio verificado. No inventes organizaciones ni retos."
          : "You cannot publish a challenge without a verified partner. Do not invent organizations or challenges."}
      </p>
      <div className="row">
        <button className="btn btn-sm btn-primary" type="submit" disabled={busy}>
          {busy ? (es ? "Guardando…" : "Saving…") : challenge ? (es ? "Guardar cambios" : "Save changes") : es ? "Crear reto" : "Create challenge"}
        </button>
        {message ? <span className="tiny muted" role="status">{message}</span> : null}
      </div>
    </form>
  );
}

function InterestForm({ interest, lang }: { interest: CommunityInterestRow; lang: Lang }) {
  const es = lang === "es";
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage(null);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/admin/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_interest",
          id: interest.id,
          status: form.get("status"),
          verification: form.get("verification"),
          orgFeedback: form.get("orgFeedback"),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setMessage(data.error ?? (es ? "No se pudo actualizar." : "Could not update."));
        return;
      }
      setMessage(es ? "Contribución actualizada." : "Contribution updated.");
      router.refresh();
    } catch {
      setMessage(es ? "Sin conexión." : "No connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="stack" style={{ gap: "0.5rem" }} onSubmit={submit}>
      <div className="filter-bar">
        <div className="field">
          <label className="label" htmlFor={`ci-${interest.id}-status`}>{es ? "Estado" : "Status"}</label>
          <select className="select" id={`ci-${interest.id}-status`} name="status" defaultValue={interest.status}>
            <option value="submitted">submitted</option>
            <option value="accepted">accepted</option>
            <option value="declined">declined</option>
            <option value="completed">completed</option>
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor={`ci-${interest.id}-verification`}>{es ? "Verificación" : "Verification"}</label>
          <select className="select" id={`ci-${interest.id}-verification`} name="verification" defaultValue={interest.verification}>
            <option value="self_reported">{es ? "Declarado por el estudiante" : "Self-reported"}</option>
            <option value="platform_validated">{es ? "Validado en la plataforma" : "Platform-validated"}</option>
            <option value="organization_verified">{es ? "Comentario del socio registrado" : "Partner feedback recorded"}</option>
          </select>
        </div>
      </div>
      <div className="field">
        <label className="label" htmlFor={`ci-${interest.id}-feedback`}>{es ? "Comentario del socio (obligatorio para verificación del socio)" : "Partner feedback (required for organization verification)"}</label>
        <textarea className="textarea" id={`ci-${interest.id}-feedback`} name="orgFeedback" rows={2} maxLength={1200} defaultValue={interest.org_feedback ?? ""} />
      </div>
      <div className="row">
        <button className="btn btn-sm btn-primary" type="submit" disabled={busy}>
          {busy ? (es ? "Guardando…" : "Saving…") : es ? "Guardar contribución" : "Save contribution"}
        </button>
        {message ? <span className="tiny muted" role="status">{message}</span> : null}
      </div>
    </form>
  );
}

export function AdminCommunity({
  challenges,
  interests,
  pathOptions,
  lang,
}: {
  challenges: CommunityChallengeRow[];
  interests: CommunityInterestRow[];
  pathOptions: { id: string; title: string }[];
  lang: Lang;
}) {
  const es = lang === "es";
  return (
    <div className="stack-lg">
      <p className="small muted" style={{ maxWidth: "66ch" }}>
        {es
          ? "Piloto controlado de Impacto comunitario. Los retos se publican solo con un socio verificado. El interés del estudiante no es aceptación. Los comentarios de socios se registran después de recibirlos; no inventamos verificaciones."
          : "Controlled Community Impact pilot. Challenges are published only with a verified partner. Learner interest is not acceptance. Partner feedback is recorded after it is received; we do not invent verification."}
      </p>
      <section>
        <div className="section-head">
          <div>
            <p className="eyebrow">{es ? "Nuevo" : "New"}</p>
            <h2>{es ? "Crear reto comunitario" : "Create community challenge"}</h2>
          </div>
        </div>
        <div className="plate">
          <div className="plate-body">
            <ChallengeForm lang={lang} pathOptions={pathOptions} />
          </div>
        </div>
      </section>
      <section>
        <div className="section-head">
          <h2>{es ? "Retos" : "Challenges"}</h2>
          <span className="badge">{challenges.length}</span>
        </div>
        {challenges.length === 0 ? (
          <p className="small muted">{es ? "Aún no hay retos registrados." : "No challenges recorded yet."}</p>
        ) : (
          <div className="stack">
            {challenges.map((challenge) => (
              <article className="plate" key={challenge.id}>
                <div className="plate-body stack" style={{ gap: "0.5rem" }}>
                  <div className="row" style={{ gap: "0.4rem", flexWrap: "wrap" }}>
                    <span className={`badge ${challenge.status === "published" ? "badge-ok" : "badge-warn"}`}>{challenge.status}</span>
                    <span className="badge">{challenge.organization}</span>
                    <span className="badge">{challenge.verified_partner ? (es ? "Socio verificado" : "Verified partner") : es ? "Socio sin verificar" : "Unverified partner"}</span>
                  </div>
                  <h3 style={{ fontSize: "1.1rem" }}>{challenge.title}</h3>
                  <details>
                    <summary className="small" style={{ cursor: "pointer", padding: "0.5rem 0", minHeight: "44px" }}>{es ? "Editar reto" : "Edit challenge"}</summary>
                    <div style={{ marginTop: "0.8rem" }}>
                      <ChallengeForm challenge={challenge} lang={lang} pathOptions={pathOptions} />
                    </div>
                  </details>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      <section>
        <div className="section-head">
          <h2>{es ? "Intereses y contribuciones" : "Interests and contributions"}</h2>
          <span className="badge">{interests.length}</span>
        </div>
        {interests.length === 0 ? (
          <p className="small muted">{es ? "Ningún estudiante ha enviado interés todavía." : "No learner has sent interest yet."}</p>
        ) : (
          <div className="stack">
            {interests.map((interest) => (
              <article className="plate" key={interest.id}>
                <div className="plate-body stack" style={{ gap: "0.45rem" }}>
                  <p className="small">
                    <strong>{interest.learner_name ?? (es ? "Estudiante" : "Learner")}</strong> · {interest.challenge_title} · {interest.organization}
                  </p>
                  <p className="small muted">{interest.message}</p>
                  <InterestForm interest={interest} lang={lang} />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
