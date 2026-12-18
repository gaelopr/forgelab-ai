import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/db";
import { matchOpportunities, opportunityById, opportunityMeta } from "@/lib/opportunities";
import { AppShell } from "@/components/AppShell";
import { OpportunitySaveButton } from "@/components/OpportunitySaveButton";
import { pick, type Lang } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await opportunityById(id);
  return { title: item ? item.name : "Opportunity" };
}

export default async function OpportunityDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await opportunityById(id);
  if (!item) notFound();
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const match = (await matchOpportunities(user.id, { profile })).find((row) => row.item.id === id);
  const meta = await opportunityMeta(id);

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg" style={{ maxWidth: "60rem" }}>
        <Link href="/opportunities" className="small" style={{ color: "var(--forest)", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
          <ArrowLeft size={15} aria-hidden="true" /> {es ? "Volver a oportunidades" : "Back to opportunities"}
        </Link>

        <header className="stack" style={{ gap: "0.55rem" }}>
          <p className="eyebrow">{item.type[lang] ?? item.type.en}</p>
          <h1 style={{ fontSize: "clamp(2rem, 4.4vw, 3rem)", maxWidth: "24ch" }}>{item.name}</h1>
          <p className="lede">
            {item.organization} · {pick(item.country, lang)}
          </p>
          <div className="row" style={{ gap: "0.55rem", flexWrap: "wrap", marginTop: "0.4rem" }}>
            <a className="btn btn-primary" href={item.url} target="_blank" rel="noopener noreferrer">
              {es ? "Ir a la página oficial" : "Go to the official page"} <ExternalLink size={15} aria-hidden="true" />
            </a>
            {match ? <OpportunitySaveButton opportunityId={item.id} initialSaved={match.saved} lang={lang} /> : null}
          </div>
        </header>

        <p className="banner">
          {es
            ? "Openlearn no gestiona esta oportunidad ni garantiza admisión, beca o empleo. La información viene del registro oficial; confirma todos los detalles en la fuente."
            : "Openlearn does not manage this opportunity and does not guarantee admission, a scholarship or employment. The information comes from the official record; confirm every detail at the source."}
        </p>

        <div className="dash-layout">
          <div className="stack-lg" style={{ minWidth: 0 }}>
            <section className="detail-block">
              <h2>{es ? "Organización y fuente oficial" : "Organization and official source"}</h2>
              <dl className="detail-list">
                <div>
                  <dt>{es ? "Organización" : "Organization"}</dt>
                  <dd>{item.organization}</dd>
                </div>
                <div>
                  <dt>{es ? "Fuente oficial" : "Official source"}</dt>
                  <dd>
                    <a href={item.url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--forest)", wordBreak: "break-word" }}>
                      {item.url}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>{es ? "País o región" : "Country or region"}</dt>
                  <dd>{pick(item.country, lang)}</dd>
                </div>
                <div>
                  <dt>{es ? "Última verificación del registro" : "Record last verified"}</dt>
                  <dd>{item.verified}</dd>
                </div>
              </dl>
            </section>

            <section className="detail-block">
              <h2>{es ? "Requisitos y elegibilidad" : "Requirements and eligibility"}</h2>
              <dl className="detail-list">
                <div>
                  <dt>{es ? "Elegibilidad" : "Eligibility"}</dt>
                  <dd>{pick(item.eligibility, lang)}</dd>
                </div>
                <div>
                  <dt>{es ? "Requisitos" : "Requirements"}</dt>
                  <dd>{pick(item.requirements, lang)}</dd>
                </div>
                <div>
                  <dt>{es ? "Nivel educativo indicado" : "Stated education level"}</dt>
                  <dd>
                    {meta?.levels?.length
                      ? meta.levels.join(", ")
                      : es
                        ? "El registro verificado no indica un nivel concreto. Revisa la página oficial."
                        : "The verified record does not state a specific level. Check the official page."}
                  </dd>
                </div>
                <div>
                  <dt>{es ? "Edad" : "Age"}</dt>
                  <dd>
                    {meta && meta.ageMin !== null && meta.ageMax !== null
                      ? `${meta.ageMin}–${meta.ageMax}`
                      : es
                        ? "El registro verificado no indica un límite de edad. No lo inferimos."
                        : "The verified record does not state an age limit. We do not infer one."}
                  </dd>
                </div>
                <div>
                  <dt>{es ? "Idioma" : "Language"}</dt>
                  <dd>
                    {meta?.language?.[lang] ??
                      (es
                        ? "El registro no indica requisitos de idioma. Revisa la página oficial."
                        : "The record does not state language requirements. Check the official page.")}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="detail-block">
              <h2>{es ? "Fecha límite, beneficios y costos" : "Deadline, benefits and costs"}</h2>
              <dl className="detail-list">
                <div>
                  <dt>{es ? "Fecha límite" : "Deadline"}</dt>
                  <dd>{pick(item.deadline, lang)}</dd>
                </div>
                <div>
                  <dt>{es ? "Beneficios / cobertura" : "Benefits / coverage"}</dt>
                  <dd>{pick(item.coverage, lang)}</dd>
                </div>
                <div>
                  <dt>{es ? "Costos" : "Costs"}</dt>
                  <dd>
                    {meta?.costs?.[lang] ??
                      (es
                        ? "El registro no detalla los costos. Confírmalos en la página oficial."
                        : "The record does not detail costs. Confirm them on the official page.")}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="detail-block">
              <h2>{es ? "Proceso de solicitud" : "Application process"}</h2>
              <p className="small" style={{ lineHeight: 1.7 }}>
                {meta?.process?.[lang] ??
                  (es
                    ? "Sigue las instrucciones de la página oficial de la organización. Openlearn no recibe solicitudes."
                    : "Follow the instructions on the organization's official page. Openlearn does not receive applications.")}
              </p>
            </section>
          </div>

          <aside className="dash-aside">
            <section className="aside-card stack" style={{ gap: "0.55rem" }}>
              <h2>{es ? "Por qué aparece para ti" : "Why this appears for you"}</h2>
              {match ? (
                <>
                  {match.reasons.map((reason, index) => (
                    <p className="small" key={index}>{es ? reason.es : reason.en}</p>
                  ))}
                  <p className="tiny muted">
                    {es
                      ? "La afinidad no es elegibilidad. Usamos solo tu meta y tus rutas, no datos personales inferidos."
                      : "Match is not eligibility. We use only your goal and your paths, not inferred personal data."}
                  </p>
                  <div>
                    <span className="badge badge-ok">
                      {es ? "Afinidad" : "Match"} {match.score}%
                    </span>
                  </div>
                  <div style={{ marginTop: "0.5rem" }}>
                    <h3 style={{ fontSize: "0.95rem" }}>{es ? "Qué debes confirmar" : "What to confirm"}</h3>
                    <ul className="small muted" style={{ paddingLeft: "1.05rem", marginTop: "0.35rem", display: "grid", gap: "0.3rem" }}>
                      {match.cautions.map((caution, index) => (
                        <li key={index}>{es ? caution.es : caution.en}</li>
                      ))}
                    </ul>
                  </div>
                </>
              ) : (
                <p className="small muted">{es ? "Este registro no está disponible para afinidad." : "This record is not available for matching."}</p>
              )}
            </section>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
