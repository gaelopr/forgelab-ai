import { requireUser } from "@/lib/auth";
import { getEnrollments, getProfile } from "@/lib/db";
import { allMilestones, getPath } from "@/lib/curriculum";
import { paths } from "@/content";
import { AppShell } from "@/components/AppShell";
import { JourneyHero } from "@/components/ui/JourneyHero";
import { TutorChat, type ContextFacts, type TutorContext } from "@/components/TutorChat";
import {
  EXPLAIN_STYLES,
  EXPLAIN_VARIANTS,
  TEACHING_MODES,
  buildLearnerContext,
  type ExplainStyle,
  type ExplainVariant,
  type TeachingMode,
} from "@/lib/companion";
import { listTutorMessages } from "@/lib/learning-store";
import { pick, type Lang } from "@/lib/i18n";

export const metadata = { title: "Openlearn Companion" };

const STYLE_LABEL: Record<string, { en: string; es: string }> = {
  simple: { en: "Simple", es: "Simple" },
  detailed: { en: "Detailed", es: "Detallada" },
  visual: { en: "Visual", es: "Visual" },
  analogy: { en: "Analogy", es: "Analogía" },
  step: { en: "Step by step", es: "Paso a paso" },
  example: { en: "Example", es: "Ejemplo" },
};

export default async function TutorPage({
  searchParams,
}: {
  searchParams: Promise<{ milestone?: string; mode?: string; explain?: string }>;
}) {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const { milestone, mode, explain } = await searchParams;
  const enrolled = (await getEnrollments(user.id)).map(getPath).filter((path) => path !== undefined);
  const source = enrolled.length > 0 ? enrolled : paths;

  const contexts: TutorContext[] = source.flatMap((path) =>
    allMilestones(path).map((item) => ({
      id: item.id,
      title: pick(item.title, lang),
      pathTitle: pick(path.title, lang),
      problem: pick(item.problem, lang),
      concepts: item.theory.map((section) => pick(section.heading, lang)),
      hints: item.hints.length,
    })),
  );

  const initialMilestone =
    milestone && contexts.some((item) => item.id === milestone) ? milestone : "";
  const initialMode = (TEACHING_MODES.includes(mode as TeachingMode) ? mode : "explain") as TeachingMode;
  const initialExplain = EXPLAIN_VARIANTS.includes(explain as ExplainVariant)
    ? (explain as ExplainVariant)
    : null;
  const initialStyle = (
    EXPLAIN_STYLES.includes(profile.explanation_style) ? profile.explanation_style : "simple"
  ) as ExplainStyle;

  const history = (await listTutorMessages(user.id, 30)).map((message) => ({
    role: message.role,
    text: message.text,
    mode: message.mode,
  }));

  const ctx = await buildLearnerContext(user.id, initialMilestone || contexts[0]?.id, lang);
  const goalLabels: Record<string, { en: string; es: string }> = {
    english: { en: "Learn English for work", es: "Aprender inglés para el trabajo" },
    finance: { en: "Manage money better", es: "Manejar mejor mi dinero" },
    business: { en: "Start a small business", es: "Empezar un negocio pequeño" },
    math: { en: "Understand maths from zero", es: "Entender matemáticas desde cero" },
    science: { en: "Learn science", es: "Aprender ciencia" },
    programming: { en: "Learn programming", es: "Aprender programación" },
    digital: { en: "Digital skills", es: "Habilidades digitales" },
    ai: { en: "Understand artificial intelligence", es: "Entender inteligencia artificial" },
    data: { en: "Work with data", es: "Trabajar con datos" },
    web: { en: "Build web apps", es: "Crear apps web" },
    job: { en: "Get a better job", es: "Conseguir un mejor trabajo" },
    career: { en: "Build a career", es: "Construir una carrera" },
    school: { en: "Return to study", es: "Volver a estudiar" },
  };
  const contextFacts: ContextFacts = {
    goal: ctx.goal ? goalLabels[ctx.goal]?.[lang] ?? ctx.goal : es ? "sin definir" : "not set",
    language: es ? "Español" : "English",
    time: es ? `unos ${ctx.minutesPerDay} min al día` : `about ${ctx.minutesPerDay} min a day`,
    connectivity:
      ctx.connectivity === "offline"
        ? es ? "casi sin conexión" : "rarely online"
        : ctx.connectivity === "limited"
          ? es ? "limitada" : "limited"
          : ctx.connectivity === "reliable"
            ? es ? "confiable" : "reliable"
            : es ? "sin dato" : "not set",
    style: STYLE_LABEL[ctx.explanationStyle]?.[lang] ?? ctx.explanationStyle,
    path: ctx.currentPath ? pick(ctx.currentPath.title, lang) : es ? "ninguna todavía" : "none yet",
    milestone: ctx.currentMilestone ? pick(ctx.currentMilestone.title, lang) : es ? "sin hito abierto" : "no milestone open",
    known: ctx.knownConcepts.slice(0, 5).map((item) => pick(item.label, lang)),
    reinforce: ctx.needsReinforcement.slice(0, 4).map((item) => pick(item.label, lang)),
    projects: ctx.completedProjects.slice(0, 3).map((item) => pick(item.title, lang)),
  };

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <JourneyHero
        art="companion"
        tone="peach"
        eyebrow={es ? "Acompañante" : "Companion"}
        title={es ? "Piensa en voz alta con tu acompañante." : "Think out loud with your companion."}
        description={
          es
            ? "Explica, pregunta, practica, corrige errores o planifica tu proyecto. Te da pistas antes de la respuesta."
            : "Explain, ask, practise, debug mistakes or plan your project. It gives hints before the answer."
        }
      >
        <span className="badge badge-ok">{es ? "Te guía paso a paso" : "Guides you step by step"}</span>
        <span className="badge">{es ? "Sin respuestas hechas" : "No finished answers"}</span>
      </JourneyHero>
      <TutorChat
        lang={lang}
        contexts={contexts}
        initialMilestone={initialMilestone}
        initialMode={initialMode}
        initialExplain={initialExplain}
        initialStyle={initialStyle}
        initialHistory={history}
        contextFacts={contextFacts}
        aiConfigured={Boolean(process.env.GEMINI_API_KEY)}
      />
    </AppShell>
  );
}
