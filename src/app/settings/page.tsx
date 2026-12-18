import { requireUser } from "@/lib/auth";
import { getAccountSecurity, getProfile } from "@/lib/db";
import { AppShell } from "@/components/AppShell";
import { SettingsForm } from "@/components/SettingsForm";
import { EmailVerificationCard } from "@/components/AccountForms";
import { DeleteAccount } from "@/components/DeleteAccount";
import { t, type Lang } from "@/lib/i18n";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const security = await getAccountSecurity(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        <header>
          <p className="eyebrow">{lang === "es" ? "Tu espacio" : "Your space"}</p>
          <h1 style={{ fontSize: "clamp(2rem, 4vw, 3rem)", marginTop: "0.5rem" }}>{t(lang, "settings.title")}</h1>
          <p className="lede" style={{ marginTop: "0.8rem" }}>
            {t(lang, "settings.sub")}
          </p>
        </header>

        <div className="dash-grid">
          <div className="stack-lg">
            <SettingsForm profile={profile} lang={lang} />

            <section style={{ borderTop: "1px solid var(--rule)", paddingTop: "1.2rem" }}>
              <div className="section-head">
                <div>
                  <p className="eyebrow">{es ? "Cuenta" : "Account"}</p>
                  <h2 style={{ marginTop: "0.3rem" }}>
                    {es ? "Verificación y seguridad" : "Verification and security"}
                  </h2>
                </div>
              </div>
              <EmailVerificationCard lang={lang} verified={Boolean(security.email_verified)} />
              <p className="small muted" style={{ marginTop: "0.7rem", maxWidth: "52ch" }}>
                {security.guardian_email
                  ? es
                    ? `Tutor registrado: ${security.guardian_email}`
                    : `Guardian on file: ${security.guardian_email}`
                  : es
                    ? "Si eres menor de 13 años, al crear la cuenta pedimos el correo de un adulto de confianza y su permiso."
                    : "For children under 13, creating an account asks for a trusted adult's email and their consent."}
              </p>
              <p className="small muted" style={{ marginTop: "0.35rem", maxWidth: "52ch" }}>
                {es
                  ? "Si olvidas tu contraseña, puedes pedir un enlace de recuperación desde la pantalla de inicio de sesión."
                  : "If you forget your password, you can request a recovery link from the sign-in screen."}
              </p>
            </section>

            <section>
              <div className="section-head">
                <div>
                  <p className="eyebrow">03</p>
                  <h2 style={{ marginTop: "0.3rem" }}>{t(lang, "settings.export")}</h2>
                </div>
              </div>
              <p className="small muted" style={{ maxWidth: "52ch" }}>
                {lang === "es"
                  ? "Descarga un archivo JSON con tu perfil, progreso, portafolio y actividad."
                  : "Download a JSON file with your profile, progress, portfolio and activity."}
              </p>
              <a className="btn btn-quiet" href="/api/export" download style={{ marginTop: "0.9rem" }}>
                {t(lang, "settings.export")} ↓
              </a>
            </section>

            <section style={{ borderTop: "1px solid var(--danger)", paddingTop: "1.2rem" }}>
              <div className="section-head">
                <div>
                  <p className="eyebrow" style={{ color: "var(--danger)" }}>04</p>
                  <h2 style={{ marginTop: "0.3rem" }}>{t(lang, "settings.delete")}</h2>
                </div>
              </div>
              <div style={{ maxWidth: "30rem" }}>
                <DeleteAccount lang={lang} />
              </div>
            </section>
          </div>

          <aside className="dash-aside">
            <section>
              <p className="eyebrow">{lang === "es" ? "Cuenta" : "Account"}</p>
              <p className="serif" style={{ fontSize: "1.25rem", marginTop: "0.4rem" }}>{user.name}</p>
              <p className="small muted">{user.email}</p>
              <span className="chip" style={{ marginTop: "0.6rem" }}>{user.role}</span>
            </section>
            <section>
              <p className="eyebrow">{lang === "es" ? "Privacidad" : "Privacy"}</p>
              <p className="small muted" style={{ marginTop: "0.45rem" }}>
                {lang === "es"
                  ? "Tu portafolio es privado hasta que tú lo publiques. Nunca mostramos tu correo. Si eres menor, pide a un adulto de confianza que te ayude a revisar lo que compartes."
                  : "Your portfolio stays private until you publish it. We never show your email. If you are under 18, ask a trusted adult to help you review what you share."}
              </p>
              <p className="tiny muted" style={{ marginTop: "0.45rem" }}>
                {lang === "es"
                  ? "Puedes descargar o borrar todos tus datos desde esta página cuando quieras."
                  : "You can download or delete all your data from this page at any time."}
              </p>
            </section>
            <section>
              <p className="eyebrow">{lang === "es" ? "Diseño" : "Design"}</p>
              <p className="small muted" style={{ marginTop: "0.45rem" }}>
                {lang === "es"
                  ? "Ajustar el texto, el contraste o el espaciado cambia esta interfaz al instante."
                  : "Changing text size, contrast or spacing updates this interface immediately."}
              </p>
            </section>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
