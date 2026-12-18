import Link from "next/link";
import { cookies } from "next/headers";
import { Mark } from "@/components/Mark";
import { VerifyEmailForm } from "@/components/AccountForms";
import { LANG_COOKIE_NAME } from "@/lib/auth";
import type { Lang } from "@/lib/i18n";

export const metadata = { title: "Verify email" };

export default async function VerifyEmailPage({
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
          <h1>{es ? "Verifica tu correo" : "Verify your email"}</h1>
          <VerifyEmailForm lang={lang} token={token ?? ""} />
        </div>
      </div>
    </main>
  );
}
