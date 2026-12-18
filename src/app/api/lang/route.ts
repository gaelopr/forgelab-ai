import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentUser, LANG_COOKIE_NAME } from "@/lib/auth";
import { updateProfile } from "@/lib/db";

/** Language switch that works without JavaScript: a plain link. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const to = url.searchParams.get("to") === "es" ? "es" : "en";
  const next = url.searchParams.get("next") || "/dashboard";
  const scope = url.searchParams.get("scope") || "ui";
  const safeNext = next.startsWith("/") ? next : "/dashboard";

  const store = await cookies();
  store.set(LANG_COOKIE_NAME, to, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });

  const user = await getCurrentUser();
  if (user) {
    if (scope === "content") await updateProfile(user.id, { content_lang: to });
    else if (scope === "ai") await updateProfile(user.id, { ai_lang: to });
    else await updateProfile(user.id, { ui_lang: to });
  }
  return NextResponse.redirect(new URL(safeNext, request.url), 303);
}
