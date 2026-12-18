import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { AuthForm } from "@/components/AuthForm";
import { Mark } from "@/components/Mark";
import { Mascot } from "@/components/illustrations/WorldArt";
import { JourneyArt } from "@/components/illustrations/JourneyArt";
import { getCurrentUser, LANG_COOKIE_NAME } from "@/lib/auth";
import type { Lang } from "@/lib/i18n";

export const metadata = { title: "Create account" };
export default async function SignupPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  const lang: Lang = (await cookies()).get(LANG_COOKIE_NAME)?.value === "es" ? "es" : "en";
  const es = lang === "es";

  return (
    <main id="main" className="auth-grid" tabIndex={-1}>
      <aside className="auth-aside">
        <Link href="/" className="brand">
          <Mark />
          Openlearn
        </Link>
        <div className="auth-welcome">
          <div className="auth-scene" aria-hidden="true">
            <JourneyArt kind="onboarding" />
          </div>
          <p className="eyebrow">{es ? "Empieza hoy" : "Start today"}</p>
          <p className="auth-title">
            {es ? (
              <>
                Construye algo real. <em>Aprende en el camino.</em>
              </>
            ) : (
              <>
                Build something real. <em>Learn along the way.</em>
              </>
            )}
          </p>
          <p className="small muted auth-sub">
            {es
              ? "Elige un proyecto que te importe. Aprenderás cada idea justo cuando la necesites."
              : "Choose a project you care about. You will learn each idea at the moment you need it."}
          </p>
        </div>
        <p className="mono auth-foot">
          {es ? "GRATIS · SIN TARJETA · FUNCIONA SIN CONEXIÓN" : "FREE · NO CARD · WORKS OFFLINE"}
        </p>
      </aside>

      <div className="auth-main">
        <div className="auth-panel auth-card stack-lg">
          <div className="auth-card-head">
            <div className="auth-mascot" aria-hidden="true">
              <Mascot mood="wink" />
            </div>
            <div>
              <h1>{es ? "Crea tu cuenta" : "Create your account"}</h1>
              <p className="small muted" style={{ marginTop: "0.35rem" }}>
                {es ? "Sin pagos. Sin tarjeta. Solo ganas de aprender." : "No payment. No card. Just a goal to learn."}
              </p>
            </div>
          </div>

          <AuthForm mode="signup" lang={lang} />

          <p className="tiny muted" style={{ maxWidth: "40ch" }}>
            {es
              ? "Guardamos solo lo necesario para tu aprendizaje: nombre, correo, progreso y preferencias. Puedes descargar o borrar tus datos cuando quieras."
              : "We store only what learning needs: name, email, progress and preferences. You can download or delete your data at any time."}
          </p>
        </div>
      </div>
    </main>
  );
}
