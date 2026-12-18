import Link from "next/link";
import { notFound } from "next/navigation";
import { getPortfolioEntry, findUserById } from "@/lib/db";
import { skillLabel } from "@/lib/curriculum";
import { Mark } from "@/components/Mark";
import { formatDate, pick, type Lang } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function PublicProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entry = await getPortfolioEntry(id);
  if (!entry || !entry.is_public) notFound();
  const owner = await findUserById(entry.user_id);
  const lang: Lang = "en";

  let skills: string[] = [];
  try {
    skills = JSON.parse(entry.skills ?? "[]") as string[];
  } catch {
    skills = [];
  }

  return (
    <div>
      <header className="site-head">
        <Link href="/" className="brand">
          <Mark />
          Openlearn
        </Link>
        <span className="eyebrow">Public work record</span>
      </header>

      <main id="main" tabIndex={-1} style={{ padding: "clamp(2rem, 6vw, 4.5rem) var(--pad)" }}>
        <div style={{ maxWidth: "48rem", margin: "0 auto" }}>
          <p className="eyebrow">Project · {formatDate(entry.updated_at, lang)}</p>
          <h1 style={{ fontSize: "clamp(2.1rem, 5vw, 3.4rem)", marginTop: "0.7rem" }}>{entry.title}</h1>
          <p className="small muted" style={{ marginTop: "0.9rem" }}>
            Built by {owner?.name ?? "a learner"}
          </p>

          <hr className="divider" style={{ margin: "2rem 0" }} />

          <section>
            <p className="eyebrow">About this project</p>
            <p className="prose" style={{ marginTop: "0.7rem" }}>
              {entry.summary}
            </p>
          </section>

          {entry.reflection ? (
            <section style={{ marginTop: "2.2rem" }}>
              <p className="eyebrow">What the learner says</p>
              <p className="pull-quote" style={{ marginTop: "0.8rem", fontSize: "1.25rem" }}>
                {entry.reflection}
              </p>
            </section>
          ) : null}

          <section style={{ marginTop: "2.2rem" }}>
            <p className="eyebrow">Skills demonstrated</p>
            <ul style={{ listStyle: "none", padding: 0, margin: "0.8rem 0 0", display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
              {[...new Set(skills)].map((skillId) => (
                <li className="chip" key={skillId}>
                  {pick(skillLabel(skillId), lang)}
                </li>
              ))}
            </ul>
          </section>

          {entry.deliverable ? (
            <section style={{ marginTop: "2.2rem" }}>
              <p className="eyebrow">The work</p>
              <a
                className="btn btn-primary"
                href={entry.deliverable}
                rel="noopener noreferrer nofollow"
                target="_blank"
                style={{ marginTop: "0.8rem" }}
              >
                Open the deliverable ↗
              </a>
            </section>
          ) : null}

          <hr className="divider" style={{ margin: "2.5rem 0 1rem" }} />
          <p className="tiny muted" style={{ maxWidth: "40rem" }}>
            Self-published work record. Not an official accreditation. OPENLEARN does not show learner
            email addresses or private reflections.
          </p>
        </div>
      </main>
    </div>
  );
}
