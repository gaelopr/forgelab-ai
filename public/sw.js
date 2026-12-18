/* OPENLEARN service worker (v3).
 * Rules:
 *  - Static assets: stale-while-revalidate in a versioned cache.
 *  - API responses: never cached here. Private learning data lives in responses
 *    and must not stay in a shared HTTP cache.
 *  - Normal pages: network only. They contain personal progress and are not
 *    saved in Cache Storage.
 *  - Offline reader pages: network first; only /offline and /offline/read/*
 *    are cached, in a private cache that is cleared on sign-out.
 */
const VERSION = "openlearn-static-v6";
// The private cache keeps the same name across worker versions. On activate,
// saved reader pages are re-cached with the new assets before old static
// caches are removed, so a saved path stays readable after an app update.
const PRIVATE = "openlearn-private-v3";
const SHELL = ["/offline", "/manifest.webmanifest", "/icon.svg"];
const OFFLINE_FALLBACK = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline · Openlearn</title><style>body{font-family:system-ui,sans-serif;max-width:32rem;margin:3rem auto;padding:0 1.25rem;line-height:1.6;color:#1c2a25;background:#f8f8f5}h1{font-size:1.7rem}a{color:#1f4d3d}</style></head><body><h1>You are offline</h1><p>This page needs a connection. Saved paths and notes are available in Offline learning.</p><p><a href="/offline">Open Offline learning</a></p></body></html>`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) =>
      Promise.all(SHELL.map((url) => cache.add(url).catch(() => undefined))),
    ),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      const legacy = keys.filter(
        (key) => key === "openlearn-v2" || key === "openlearn-static-v2" || key === "openlearn-private-v2",
      );
      const oldVersioned = keys.filter(
        (key) =>
          key !== VERSION &&
          key !== PRIVATE &&
          (key.startsWith("openlearn-static-") || key.startsWith("openlearn-private-")),
      );
      const privateCache = await caches.open(PRIVATE);
      const savedUrls = (await privateCache.keys()).map((request) => new URL(request.url).pathname);
      let refreshed = true;
      if (savedUrls.length > 0) {
        refreshed = await cacheOfflinePages(savedUrls).catch(() => false);
      }
      await Promise.all(legacy.map((key) => caches.delete(key)));
      if (refreshed) {
        await Promise.all(oldVersioned.map((key) => caches.delete(key)));
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/_next/static") || url.pathname.startsWith("/icon") || url.pathname === "/manifest.webmanifest") {
    event.respondWith(staleWhileRevalidate(event, request));
    return;
  }

  if (request.mode === "navigate") {
    if (url.pathname === "/offline" || url.pathname.startsWith("/offline/read/")) {
      event.respondWith(networkFirstPrivate(request));
    } else {
      // Personal pages are never written to Cache Storage.
      event.respondWith(networkOnly(request));
    }
  }
});

async function staleWhileRevalidate(event, request) {
  const cache = await caches.open(VERSION);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => null);
  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  return (await network) || new Response("Offline and not cached.", { status: 503 });
}

async function networkOnly(request) {
  try {
    return await fetch(request);
  } catch {
    const offline = await caches.match("/offline").catch(() => undefined);
    if (offline && new URL(request.url).pathname === "/offline") return offline;
    return new Response(OFFLINE_FALLBACK, {
      status: 503,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
}

async function networkFirstPrivate(request) {
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected) {
      const cache = await caches.open(PRIVATE);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    const shell = await caches.match("/offline");
    if (shell && new URL(request.url).pathname === "/offline") return shell;
    return new Response(OFFLINE_FALLBACK, {
      status: 503,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
}

async function cacheOfflinePages(urls) {
  const privateCache = await caches.open(PRIVATE);
  const staticCache = await caches.open(VERSION);
  const allowed = urls.filter(
    (url) => url === "/offline" || url.startsWith("/offline/read/"),
  );
  let ok = true;
  const assets = new Set();
  await Promise.all(
    allowed.map(async (url) => {
      try {
        const response = await fetch(url, { credentials: "same-origin" });
        if (!response.ok || response.redirected) {
          ok = false;
          return;
        }
        const html = await response.clone().text();
        // Cache the scripts, styles and font references needed by this page,
        // including references inside the inline Next.js data payload.
        for (const match of html.matchAll(/\/_next\/static\/[A-Za-z0-9_./~%-]+/g)) {
          assets.add(match[0]);
        }
        await privateCache.put(url, response);
      } catch {
        ok = false;
      }
    }),
  );
  await Promise.all(
    Array.from(assets).map(async (asset) => {
      try {
        const existing = await staticCache.match(asset);
        if (existing) return;
        const response = await fetch(asset);
        if (response.ok) await staticCache.put(asset, response);
      } catch {
        // A single optional chunk does not cancel the whole download.
      }
    }),
  );
  return ok && allowed.length > 0;
}

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }
  if (data.type === "CLEAR_PRIVATE_DATA") {
    event.waitUntil(
      caches.delete(PRIVATE).then(() => {
        if (event.ports[0]) event.ports[0].postMessage({ ok: true });
      }),
    );
    return;
  }
  if (data.type === "CACHE_URLS" && Array.isArray(data.urls)) {
    const reply = event.ports[0];
    event.waitUntil(
      cacheOfflinePages(data.urls)
        .then((ok) => {
          if (reply) reply.postMessage({ ok });
        })
        .catch(() => {
          if (reply) reply.postMessage({ ok: false });
        }),
    );
  }
});
