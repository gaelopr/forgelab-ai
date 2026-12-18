import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/db";
import { OnboardingForm } from "@/components/OnboardingForm";
import { Mark } from "@/components/Mark";
import { JourneyHero } from "@/components/ui/JourneyHero";

export const metadata = { title: "Set up your path" };
export default async function OnboardingPage() {
  const user = await requireUser();
  if (user.role !== "student") redirect("/dashboard");
  const profile = await getProfile(user.id);
  const lang = profile.ui_lang;
  const es = lang === "es";

  return (
    <main id="main" tabIndex={-1} className="onboarding-page">
      <div style={{ maxWidth: "52rem", margin: "0 auto" }} className="stack-lg">
        <div className="row-between" style={{ flexWrap: "wrap", gap: "0.75rem" }}>
          <Link href="/dashboard" className="brand">
            <Mark />
            Openlearn
          </Link>
          <Link className="small muted" href="/dashboard">
            {es ? "Volver al inicio" : "Back to home"}
          </Link>
        </div>

        <JourneyHero
          art="onboarding"
          tone="sun"
          eyebrow={es ? "Tu punto de partida" : "Your starting point"}
          title={es ? "Encontremos tu primer paso." : "Let's find your first step."}
          description={
            es
              ? "No hay respuestas correctas. Usamos tus respuestas para recomendarte una ruta realista y ajustar el idioma y el ritmo."
              : "There are no correct answers. We use your answers to recommend a realistic path and adjust the language and pace."
          }
        >
          <span className="badge badge-warm">{es ? "Toma menos de 2 minutos" : "Takes under 2 minutes"}</span>
          <span className="badge badge-ok">{es ? "Puedes cambiar todo después" : "You can change it later"}</span>
        </JourneyHero>

        <OnboardingForm lang={lang} />
      </div>
    </main>
  );
}
