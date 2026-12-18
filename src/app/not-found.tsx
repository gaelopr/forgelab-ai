import Link from "next/link";
import { Mark } from "@/components/Mark";

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} style={{ padding: "2rem var(--pad) 4rem" }}>
      <div style={{ maxWidth: "40rem", margin: "0 auto" }} className="stack-lg">
        <Link href="/" className="brand">
          <Mark />
          Openlearn
        </Link>
        <p className="eyebrow">Error 404</p>
        <h1 style={{ fontSize: "clamp(2rem, 4.5vw, 3rem)" }}>We could not find that page.</h1>
        <p className="lede">
          The link may be old, or the project may be private. Nothing you saved has been lost.
        </p>
        <hr className="divider" />
        <div className="row">
          <Link className="btn btn-primary" href="/dashboard">
            Go to dashboard
          </Link>
          <Link className="btn btn-quiet" href="/paths">
            Learning paths
          </Link>
        </div>
      </div>
    </main>
  );
}
