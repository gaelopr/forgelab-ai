"use client";

import Link from "next/link";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" tabIndex={-1} style={{ padding: "2rem var(--pad) 4rem" }}>
      <div style={{ maxWidth: "40rem", margin: "0 auto" }} className="stack-lg">
        <Link href="/" className="brand">
          OPENLEARN
        </Link>
        <p className="eyebrow">Something went wrong</p>
        <h1 style={{ fontSize: "clamp(2rem, 4.5vw, 3rem)" }}>The page stopped here.</h1>
        <p className="lede">
          Your saved work is still on the server or on this device. Try the page again.
        </p>
        <div className="row">
          <button className="btn btn-primary" type="button" onClick={reset}>
            Try again
          </button>
          <a className="btn btn-quiet" href="/dashboard">
            Go to dashboard
          </a>
        </div>
      </div>
    </main>
  );
}
