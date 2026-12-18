import Link from "next/link";
import { cookies } from "next/headers";
import { Mark } from "@/components/Mark";
import { ForgotPasswordForm } from "@/components/AccountForms";
import { LANG_COOKIE_NAME } from "@/lib/auth";
import type { Lang } from "@/lib/i18n";

export const metadata = { title: "Recover account" };

export default async function ForgotPasswordPage() {
  const lang: Lang = (await cookies()).get(LANG_COOKIE_NAME)?.value === "es" ? "es" : "en";
  const es = lang === "es";
  return (
    <main id="main" className="page" tabIndex={-1}>
      <div className="page-inner" style={{ maxWidth: "34rem", margin: "0 auto", paddingTop: "2rem" }}>
        <div className="auth-panel auth-card stack-lg">
          <Link href="/login" className="brand">
            <Mark /> Openlearn
          </Link>
          <div>
            <h1>{es ? "Recupera tu cuenta" : "Recover your account"}</h1>
            <p className="small muted" style={{ marginTop: "0.4rem" }}>
              {es
                ? "Escribe tu correo y te enviaremos un enlace para elegir una contraseña nueva."
                : "Enter your email and we will send a link to choose a new password."}
            </p>
          </div>
          <ForgotPasswordForm lang={lang} />
          <p className="small" style={{ margin: 0 }}>
            <Link href="/login">← {es ? "Volver a iniciar sesión" : "Back to sign in"}</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
