import { NextResponse, type NextRequest } from "next/server";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Central request guard for API routes.
 * 1. Reject state-changing requests that come from another site. This is a
 *    server-side CSRF control in addition to SameSite cookies.
 * 2. Mark API responses as private so proxies and shared caches never keep
 *    personal learning data.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith("/api/")) return NextResponse.next();

  if (MUTATING.has(request.method)) {
    const origin = request.headers.get("origin");
    const fetchSite = request.headers.get("sec-fetch-site");
    if (fetchSite === "cross-site") {
      return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
    }
    if (origin) {
      let originHost = "";
      try {
        originHost = new URL(origin).host;
      } catch {
        originHost = "";
      }
      const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
      if (!originHost || !host || originHost !== host) {
        return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
      }
    }
  }

  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Content-Type-Options", "nosniff");
  return response;
}

export const config = {
  matcher: "/api/:path*",
};
