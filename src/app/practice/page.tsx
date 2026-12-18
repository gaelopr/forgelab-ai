import Link from "next/link";
import { ArrowRight, Brain, Clock } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getProfile, getProgress } from "@/lib/db";
import { findMilestone } from "@/lib/curriculum";
import { dueMemoryItems, ensureMemoryItems } from "@/lib/learning-store";
import { AppShell } from "@/components/AppShell";
import { FocusSession } from "@/components/FocusSession";
import { JourneyHero } from "@/components/ui/JourneyHero";
import { pick, type Lang } from "@/lib/i18n";

export const metadata = { title: "Practice and review" };

export default async function PracticePage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const progress = await getProgress(user.id);
  await ensureMemoryItems(user.id, progress);
  const reviews = (await dueMemoryItems(user.id))
    .map((item) => {
      const found = findMilestone(item.item_id);
      return found ? { item, row: found.milestone, path: found.path } : null;
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const labs = [
    {
      title: es ? "Laboratorio de finanzas" : "Finance lab",
      description: es
        ? "Presupuestos, porcentajes y decisiones de ahorro con la ruta «Haz que tu dinero dure el mes»."
        : "Budgets, percentages and saving decisions with the “Make your money last the month” path.",
      href: "/paths/money-basics",
      action: es ? "Ir a la ruta" : "Open path",
      available: true,
    },
    {
      title: es ? "Laboratorio de inglés" : "English lab",
      description: es
        ? "Lee un aviso, escribe un correo corto y practica una presentación de trabajo."
        : "Read a notice, write a short email and practise a work introduction.",
      href: "/paths/english-for-work",
      action: es ? "Ir a la ruta" : "Open path",
      available: true,
    },
    {
      title: es ? "Laboratorio de tecnología" : "Technology lab",
      description: es
        ? "Practica código en las rutas de programación, web e inteligencia artificial."
        : "Practise code in the programming, web and artificial intelligence paths.",
      href: "/workspace",
      action: es ? "Abrir espacios" : "Open workspaces",
      available: true,
    },
    {
      title: es ? "Laboratorio de ciencia" : "Science lab",
      description: es
        ? "Experimentos con materiales sencillos. Todavía estamos preparando esta ruta."
        : "Experiments with simple materials. We are still preparing this path.",
      href: "",
      action: es ? "En preparación" : "In preparation",
      available: false,
    },
    {
      title: es ? "Laboratorio de negocios" : "Business lab",
      description: es
        ? "Modelo de negocio y precios. Todavía estamos preparando esta ruta."
        : "Business model canvas and pricing. We are still preparing this path.",
      href: "",
      action: es ? "En preparación" : "In preparation",
      available: false,
    },
  ];

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <JourneyHero
        art="practice"
        eyebrow={es ? "Práctica y repaso" : "Practice and review"}
        title={es ? "Practica un poco, con el tiempo que tengas." : "Practise a little, with the time you have."}
        description={
          es
            ? "Usa una sesión corta para avanzar. Si dejas una pausa, puedes volver sin perder nada."
            : "Use a short session to move forward. If you take a break, you can return without losing anything."
        }
      />

      <div className="practice-layout">
        <div className="stack-lg">
          <FocusSession lang={lang} />

          <section aria-labelledby="labs-heading" className="stack">
            <div className="row" style={{ gap: "0.5rem" }}>
              <Brain size={20} aria-hidden="true" style={{ color: "var(--forest)" }} />
              <h2 id="labs-heading" style={{ fontSize: "1.4rem" }}>
                {es ? "Laboratorios de práctica" : "Practice labs"}
              </h2>
            </div>
            <div className="lab-grid">
              {labs.map((lab) => (
                <article className={`lab-card ${lab.available ? "" : "lab-card-muted"}`} key={lab.title}>
                  <h3 style={{ fontSize: "1.1rem" }}>{lab.title}</h3>
                  <p className="small muted">{lab.description}</p>
                  {lab.available ? (
                    <Link className="btn btn-sm btn-quiet" href={lab.href}>
                      {lab.action} <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  ) : (
                    <span className="badge">{lab.action}</span>
                  )}
                </article>
              ))}
            </div>
            <p className="tiny muted">
              {es
                ? "Cada materia usa la herramienta adecuada: hoja de trabajo, escritura o editor de código. No usamos un editor de código para todo."
                : "Each subject uses the right tool: a worksheet, a writing area or a code editor. We do not use a code editor for everything."}
            </p>
          </section>
        </div>

        <aside className="aside-card stack">
          <h2>{es ? "Repaso espaciado" : "Spaced review"}</h2>
          <p className="small muted">
            {es
              ? "Los repasos espaciados usan intervalos que empiezan el mismo día, 1, 3, 7, 14 y 30 días y se adaptan a tu desempeño. No son valores óptimos universales."
              : "Spaced reviews start with same-day, 1, 3, 7, 14 and 30-day intervals and adapt to your performance. They are not universal optimal values."}
          </p>
          {reviews.length === 0 ? (
            <p className="small" style={{ fontWeight: 600 }}>
              {es ? "No hay repasos pendientes hoy. Estás al día." : "No reviews due today. You're all caught up."}
            </p>
          ) : (
            <>
              <p className="small muted">
                {reviews.length} {reviews.length === 1 ? es ? "concepto" : "concept" : es ? "conceptos" : "concepts"} · ≈ {Math.min(15, Math.max(5, reviews.length * 3))} min
              </p>
              <ul className="review-list">
                {reviews.slice(0, 5).map((review) => (
                  <li key={review.item.item_id}>
                    <Link href={`/learn/${review.path.id}/${review.row.id}`}>
                      <span style={{ fontWeight: 600, color: "var(--ink)" }}>
                        {pick(review.row.title, lang)}
                      </span>
                      <span className="tiny muted" style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                        <Clock size={12} aria-hidden="true" />
                        {review.row.minutes} {es ? "min" : "min"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link className="btn btn-primary btn-sm" href="/review">
                {es ? "Empezar repaso diario" : "Start daily review"}
              </Link>
            </>
          )}
        </aside>
      </div>
    </AppShell>
  );
}
