import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getEnrollments, getProfile, getProgress } from "@/lib/db";
import { paths } from "@/content";
import { pathProgress } from "@/lib/curriculum";
import { latestDiagnostic, listDiagnostics } from "@/lib/learning-store";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { pick, type Lang } from "@/lib/i18n";

export const metadata = { title: "Starting point check" };

const LEVEL_LABEL: Record<string, { en: string; es: string }> = {
  foundation: { en: "Start from the foundations", es: "Empezar por las bases" },
  building: { en: "Build on what you know", es: "Construir sobre lo que ya sabes" },
  confident: { en: "Start with a challenge", es: "Empezar con un reto" },
};

export default async function DiagnosticIndexPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const progress = await getProgress(user.id);
  const enrolled = await getEnrollments(user.id);
  const available = [...new Set([...enrolled, ...paths.map((path) => path.id)])];
  const history = await listDiagnostics(user.id);

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        <PageHeader
          eyebrow={es ? "Punto de partida" : "Starting point"}
          title={es ? "Una revisión corta y opcional antes de empezar." : "A short, optional check before you start."}
          description={
            es
              ? "Cada revisión tiene 5 preguntas adaptativas. Sugiere un hito para empezar y detecta ideas que conviene reforzar. Puedes saltarla y empezar por el primer hito."
              : "Each check has 5 adaptive questions. It suggests a starting milestone and spots ideas to reinforce. You can skip it and start at the first milestone."
          }
        />

        <p className="banner">
          {es
            ? "La revisión no es un examen, no da dominio y no desbloquea más allá del hito sugerido y los anteriores. Responde con calma: si no sabes algo, elige «No estoy seguro»."
            : "This check is not an exam, gives no mastery and unlocks nothing beyond the suggested milestone and the ones before it. Take your time: if you do not know, choose “Not sure yet”."}
        </p>

        <div className="path-cards">
          {(await Promise.all(available.map(async (pathId) => {
            const path = paths.find((item) => item.id === pathId);
            if (!path) return null;
            const latest = await latestDiagnostic(user.id, pathId);
            const stats = pathProgress(path, progress);
            return (
              <article className="ui-card stack" key={pathId} style={{ gap: "0.65rem" }}>
                <div className="row-between" style={{ alignItems: "flex-start", gap: "0.75rem" }}>
                  <div>
                    <p className="eyebrow">{pick(path.title, lang)}</p>
                    <p className="small muted" style={{ marginTop: "0.3rem" }}>{pick(path.tagline, lang)}</p>
                  </div>
                  {latest ? <span className="badge badge-ok">{es ? "Completada" : "Done"}</span> : null}
                </div>
                {latest ? (
                  <p className="small">
                    {es ? "Última sugerencia: " : "Last suggestion: "}
                    <strong>{LEVEL_LABEL[latest.level]?.[lang] ?? latest.level}</strong>
                    {" · "}
                    <span className="muted">{latest.score}%</span>
                  </p>
                ) : (
                  <p className="small muted">
                    {enrolled.includes(pathId)
                      ? es ? "Puedes hacerla cuando quieras. La primera lección sigue abierta." : "You can take it whenever you like. The first lesson stays open."
                      : es ? "Puedes hacer la revisión aunque todavía no estés inscrito." : "You can take the check even if you are not enrolled yet."}
                  </p>
                )}
                <div className="row" style={{ flexWrap: "wrap" }}>
                  <Link className="btn btn-primary btn-sm" href={`/diagnostic/${pathId}`}>
                    {latest ? (es ? "Repetir revisión" : "Retake check") : es ? "Empezar revisión (5 min)" : "Start check (5 min)"} <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  <Link className="btn btn-quiet btn-sm" href={`/learn/${pathId}/${path.stages[0].project.milestones[0].id}`}>
                    {es ? "Saltar y empezar la primera lección" : "Skip and start the first lesson"}
                  </Link>
                </div>
                {stats.started > 0 ? (
                  <p className="tiny muted">
                    {es ? `Ya tienes ${stats.completed} de ${stats.total} hitos completados en esta ruta.` : `You already have ${stats.completed} of ${stats.total} milestones complete in this path.`}
                  </p>
                ) : null}
              </article>
            );
          })))}
        </div>

        {history.length > 0 ? (
          <section className="plate">
            <div className="plate-head">
              <span className="eyebrow">{es ? "Revisiones anteriores" : "Earlier checks"}</span>
            </div>
            <div className="plate-body">
              <ul className="small stack" style={{ gap: "0.4rem", listStyle: "none", padding: 0 }}>
                {history.slice(0, 8).map((item) => (
                  <li key={item.id} className="row-between" style={{ gap: "0.75rem", flexWrap: "wrap" }}>
                    <span>
                      {pick(paths.find((path) => path.id === item.path_id)?.title ?? { en: item.path_id, es: item.path_id }, lang)}
                      {" · "}
                      {LEVEL_LABEL[item.level]?.[lang] ?? item.level}
                    </span>
                    <span className="tiny muted">
                      {new Intl.DateTimeFormat(es ? "es-ES" : "en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(item.created_at))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}
