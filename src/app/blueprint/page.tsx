import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/db";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { BlueprintBuilder } from "@/components/BlueprintBuilder";
import type { Lang } from "@/lib/i18n";

export const metadata = { title: "My learning blueprint" };

export default async function BlueprintPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <PageHeader
        eyebrow={es ? "Planificador" : "Planner"}
        title={es ? "Mi plan de aprendizaje." : "My learning blueprint."}
        description={
          es
            ? "Cuéntanos qué quieres lograr. Te ayudamos a convertirlo en etapas, práctica y un proyecto final."
            : "Tell us what you want to achieve. We will help you turn it into stages, practice and a final project."
        }
      />
      <BlueprintBuilder lang={lang} />
    </AppShell>
  );
}
