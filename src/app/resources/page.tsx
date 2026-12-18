import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/db";
import { RESOURCES } from "@/content/resources";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ResourceVault } from "@/components/ResourceVault";
import type { Lang } from "@/lib/i18n";

export const metadata = { title: "Study resources" };

export default async function ResourcesPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <PageHeader
        eyebrow={es ? "Biblioteca de recursos" : "Resource vault"}
        title={es ? "Recursos gratuitos para aprender." : "Free resources to keep learning."}
        description={
          es
            ? "Libros abiertos, práctica y cursos gratuitos de fuentes oficiales. Cada enlace fue revisado el 16 de diciembre de 2026."
            : "Open textbooks, practice and free courses from official sources. Each link was checked on December 16, 2026."
        }
      />
      <p className="banner" style={{ marginBottom: "1.2rem" }}>
        {es
          ? "Openlearn no aloja estos materiales. Los enlaces llevan a sitios externos y la disponibilidad o el costo pueden cambiar. Revisa siempre la página oficial."
          : "Openlearn does not host these materials. Links go to external sites and availability or cost can change. Always check the official page."}
      </p>
      <ResourceVault lang={lang} items={RESOURCES} />
    </AppShell>
  );
}
