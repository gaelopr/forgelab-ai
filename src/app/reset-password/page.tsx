import Link from "next/link";
import { cookies } from "next/headers";
import { Mark } from "@/components/Mark";
import { ResetPasswordForm } from "@/components/AccountForms";
import { LANG_COOKIE_NAME } from "@/lib/auth";
import type { Lang } from "@/lib/i18n";

export const metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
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
            <h1>{es ? "Elige una contraseña nueva" : "Choose a new password"}</h1>
            <p className="small muted" style={{ marginTop: "0.4rem" }}>
              {es
                ? "El enlace funciona una sola vez y vence en una hora."
                : "The link works once and expires after one hour."}
            </p>
          </div>
          <ResetPasswordForm lang={lang} token={token ?? ""} />
        </div>
      </div>
    </main>
  );
}
