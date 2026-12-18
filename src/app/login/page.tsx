import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { AuthForm } from "@/components/AuthForm";
import { Mark } from "@/components/Mark";
import { Mascot } from "@/components/illustrations/WorldArt";
import { JourneyArt } from "@/components/illustrations/JourneyArt";
import { getCurrentUser, LANG_COOKIE_NAME } from "@/lib/auth";
import { demoSeedEnabled } from "@/lib/db";
import type { Lang } from "@/lib/i18n";

const DEMO = [
  { role: "Student", email: "demo@openlearn.app", password: "demo1234" },
  { role: "Educator", email: "educator@openlearn.app", password: "educator1234" },
  { role: "Admin", email: "admin@openlearn.app", password: "admin1234" },
];

export const metadata = { title: "Sign in" };
export default async function LoginPage() {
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
            <JourneyArt kind="auth" />
          </div>
          <p className="eyebrow">{es ? "Bienvenido de nuevo" : "Welcome back"}</p>
          <p className="auth-title">
            {es ? (
              <>
                Tu aventura te <em>está esperando</em>.
              </>
            ) : (
              <>
                Your adventure is <em>waiting for you</em>.
              </>
            )}
          </p>
          <p className="small muted auth-sub">
            {es
              ? "Tu ruta, tus proyectos y tus repasos siguen guardados. Retoma donde lo dejaste."
              : "Your path, your projects and your reviews are saved. Pick up where you left off."}
          </p>
        </div>
        <p className="mono auth-foot">
          {es ? "APRENDE · ENTIENDE · PRACTICA · CREA · REFLEXIONA" : "LEARN · UNDERSTAND · PRACTISE · BUILD · REFLECT"}
        </p>
      </aside>

      <div className="auth-main">
        <div className="auth-panel auth-card stack-lg">
          <div className="auth-card-head">
            <div className="auth-mascot" aria-hidden="true">
              <Mascot mood="happy" />
            </div>
            <div>
              <h1>{es ? "Entra a tu mundo" : "Step into your world"}</h1>
              <p className="small muted" style={{ marginTop: "0.35rem" }}>
                {es ? "Sigue creando donde lo dejaste." : "Keep building where you stopped."}
              </p>
            </div>
          </div>

          <AuthForm mode="login" lang={lang} />

          {demoSeedEnabled() ? (
          <details className="demo-details">
            <summary>{es ? "Cuentas de demostración" : "Demo accounts for review"}</summary>
            <p className="small muted" style={{ margin: "0.6rem 0 0.6rem" }}>
              {es
                ? "Úsalas para ver las vistas de estudiante, docente y administrador."
                : "Use these to inspect the student, educator and admin views."}
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">{es ? "Rol" : "Role"}</th>
                    <th scope="col">{es ? "Correo" : "Email"}</th>
                    <th scope="col">{es ? "Contraseña" : "Password"}</th>
                  </tr>
                </thead>
                <tbody>
                  {DEMO.map((account) => (
                    <tr key={account.email}>
                      <td className="small">{account.role}</td>
                      <td className="mono" style={{ fontSize: "0.72rem" }}>{account.email}</td>
                      <td className="mono" style={{ fontSize: "0.72rem" }}>{account.password}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
          ) : null}
        </div>
      </div>
    </main>
  );
}
