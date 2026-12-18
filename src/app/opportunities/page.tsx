import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/db";
import { matchOpportunities } from "@/lib/opportunities";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { OpportunityBrowser } from "@/components/OpportunityBrowser";
import type { Lang } from "@/lib/i18n";

export const metadata = { title: "Find opportunities" };

export default async function OpportunitiesPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const matches = await matchOpportunities(user.id, { profile });

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        <PageHeader
          eyebrow={es ? "Puente de oportunidades" : "Opportunity bridge"}
          title={es ? "Conecta tu aprendizaje con oportunidades reales." : "Connect your learning with real opportunities."}
          description={
            es
              ? "Becas y apoyo educativo de organizaciones oficiales. Esta sección es información educativa, no una recomendación ni una asesoría legal."
              : "Scholarships and education support from official organizations. This section is educational information, not a recommendation or legal advice."
          }
        />

        <div className="banner stack" style={{ gap: "0.35rem" }}>
          <p>
            <strong>{es ? "Antes de solicitar:" : "Before you apply:"}</strong>{" "}
            {es
              ? "Openlearn no gestiona estas oportunidades y no inventa fechas límite. Las fechas, requisitos y cobertura cambian. Confirma todo en la página oficial de cada organización."
              : "Openlearn does not manage these opportunities and does not invent deadlines. Dates, requirements and coverage change. Confirm everything on each organization's official page."}
          </p>
          <p className="tiny muted">
            {es
              ? "Enlaces verificados el 16 de diciembre de 2026. Última verificación de cada registro indicada en cada tarjeta. Las categorías sin registro verificado (certificaciones gratuitas, pasantías, concursos, etc.) no se muestran todavía para no inventar datos."
              : "Links checked on December 16, 2026. Each card shows the verification date. Categories without a verified record (free certifications, internships, competitions and others) are not shown yet, so we do not invent data."}
          </p>
        </div>

        <OpportunityBrowser lang={lang} matches={matches} />
      </div>
    </AppShell>
  );
}
