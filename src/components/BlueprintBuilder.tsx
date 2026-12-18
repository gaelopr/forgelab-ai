"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ExternalLink, Sparkles } from "lucide-react";
import { RESOURCES } from "@/content/resources";
import { getPath } from "@/lib/curriculum";
import { pick, type Lang } from "@/lib/i18n";

interface BlueprintStage {
  title: string;
  theory: string;
  project: string;
  time: number;
}

interface BlueprintResource {
  title: string;
  source: string;
  url: string;
}

interface Blueprint {
  objective: string;
  level: string;
  skills: string[];
  stages: BlueprintStage[];
  resources: BlueprintResource[];
  finalProject: string;
  weeks: number;
  pathId: string | null;
  pathTitle: string | null;
  note: string;
}

function isBlueprint(value: unknown): value is Blueprint {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<Blueprint>;
  return (
    typeof item.objective === "string" &&
    typeof item.level === "string" &&
    Array.isArray(item.skills) &&
    item.skills.length > 0 &&
    Array.isArray(item.stages) &&
    item.stages.length > 0 &&
    item.stages.every(
      (stage) =>
        stage &&
        typeof stage.title === "string" &&
        typeof stage.theory === "string" &&
        typeof stage.project === "string" &&
        typeof stage.time === "number",
    ) &&
    Array.isArray(item.resources) &&
    typeof item.finalProject === "string" &&
    typeof item.weeks === "number" &&
    (item.pathId === null || typeof item.pathId === "string") &&
    typeof item.note === "string"
  );
}

function resourceById(id: string): BlueprintResource | null {
  const found = RESOURCES.find((item) => item.id === id);
  return found ? { title: found.title, source: found.source, url: found.url } : null;
}

function levelLabel(experience: string, es: boolean) {
  if (experience === "some") return es ? "Algo de experiencia previa" : "Some previous experience";
  if (experience === "confident") return es ? "Con confianza en lo básico" : "Confident with the basics";
  return es ? "Principiante, desde cero" : "Beginner, starting from zero";
}

function weeksFor(hours: number, minutesPerDay: number) {
  const safeMinutes = Math.max(10, minutesPerDay);
  return Math.max(1, Math.ceil((hours * 60) / (safeMinutes * 5)));
}

function buildFromPath(
  pathId: string,
  objective: string,
  experience: string,
  minutesPerDay: number,
  lang: Lang,
): Blueprint | null {
  const path = getPath(pathId);
  if (!path) return null;
  const es = lang === "es";
  const stages: BlueprintStage[] = path.stages.flatMap((stage) =>
    stage.project.milestones.map((milestone) => ({
      title: pick(milestone.title, lang),
      theory: pick(milestone.theory[0]?.heading ?? milestone.title, lang),
      project: pick(milestone.building, lang),
      time: milestone.minutes,
    })),
  );
  const project = path.stages[0].project;
  const resourceMap: Record<string, string[]> = {
    "english-for-work": ["bbc-learning-english", "project-gutenberg", "gcfglobal"],
    "money-basics": ["openstax", "khan-academy", "gcfglobal"],
    "python-expense-tracker": ["code-org", "freecodecamp", "khan-academy"],
    "web-productivity-app": ["freecodecamp", "code-org", "gcfglobal"],
    "ai-data-analyzer": ["khan-academy", "openstax", "mit-ocw"],
  };
  const resources = (resourceMap[pathId] ?? ["openstax", "khan-academy"])
    .map(resourceById)
    .filter((item): item is BlueprintResource => item !== null);
  return {
    objective: objective.trim(),
    level: levelLabel(experience, es),
    skills: path.skills.map((skill) => pick(skill.label, lang)),
    stages,
    resources,
    finalProject: `${pick(project.title, lang)} — ${pick(project.deliverable, lang)}`,
    weeks: weeksFor(path.hours, minutesPerDay),
    pathId: path.id,
    pathTitle: pick(path.title, lang),
    note: es
      ? "Este plan se basa en una ruta publicada de Openlearn. No fue revisado por un docente ni equivale a una certificación acreditada."
      : "This plan is based on a published Openlearn path. It was not reviewed by an educator and is not an accredited certification.",
  };
}

function buildGeneric(
  objective: string,
  experience: string,
  minutesPerDay: number,
  lang: Lang,
): Blueprint {
  const es = lang === "es";
  const goal = objective.trim();
  const resources = ["openstax", "khan-academy", "gcfglobal"]
    .map(resourceById)
    .filter((item): item is BlueprintResource => item !== null);
  return {
    objective: goal,
    level: levelLabel(experience, es),
    skills: es
      ? ["Definir un objetivo concreto", "Buscar y resumir ideas clave", "Aplicar lo aprendido en un problema real"]
      : ["Define a concrete goal", "Find and summarise key ideas", "Apply what you learn to a real problem"],
    stages: [
      {
        title: es ? "1. Elige un problema real y pequeño" : "1. Choose one small real problem",
        theory: es
          ? "Escribe en una frase qué quieres poder hacer y por qué te importa. Un objetivo pequeño y claro es más fácil de lograr."
          : "Write one sentence about what you want to be able to do and why it matters to you. A small, clear goal is easier to reach.",
        project: es
          ? "Entrevista a una persona o revisa tu propia experiencia y escribe tres necesidades concretas."
          : "Ask one person or review your own experience and write down three concrete needs.",
        time: 30,
      },
      {
        title: es ? "2. Aprende las ideas centrales" : "2. Learn the core ideas",
        theory: es
          ? "Estudia solo los conceptos que necesitas para ese problema. Toma notas cortas con tus propias palabras."
          : "Study only the concepts you need for that problem. Take short notes in your own words.",
        project: es
          ? "Haz una lista de cinco ideas clave y explica cada una con un ejemplo de tu vida diaria."
          : "Make a list of five key ideas and explain each one with an example from your daily life.",
        time: 45,
      },
      {
        title: es ? "3. Construye y comparte tu primera evidencia" : "3. Build and share your first evidence",
        theory: es
          ? "Aplicar lo aprendido muestra qué entiendes y qué te falta practicar. Pide comentarios a alguien de confianza."
          : "Applying what you learn shows what you understand and what still needs practice. Ask someone you trust for feedback.",
        project: es
          ? "Crea un entregable pequeño (una hoja, un plan, una grabación o una presentación de una página) y revísalo con un criterio claro."
          : "Create one small deliverable (a worksheet, a plan, a recording or a one-page presentation) and check it against one clear criterion.",
        time: 45,
      },
    ],
    resources,
    finalProject: es
      ? `Un entregable de una página o prototipo que muestre cómo resolver: ${goal}`
      : `A one-page deliverable or prototype that shows how you would approach: ${goal}`,
    weeks: weeksFor(3, minutesPerDay),
    pathId: null,
    pathTitle: null,
    note: es
      ? "Todavía no hay una ruta completa de Openlearn para esta materia. Este es un plan inicial general con recursos gratuitos verificados. No fue revisado por un docente ni equivale a una certificación acreditada."
      : "Openlearn does not yet have a complete path for this subject. This is a general starter plan with verified free resources. It was not reviewed by an educator and is not an accredited certification.",
  };
}

function generateBlueprint(goal: string, experience: string, minutesPerDay: number, lang: Lang): Blueprint {
  const text = goal.toLowerCase();
  let pathId: string | null = null;
  if (/(english|ingl[eé]s|ingles|speak english|inglés)/.test(text)) {
    pathId = "english-for-work";
  } else if (/(money|budget|finance|finanz|dinero|presupuesto|ahorr|save)/.test(text)) {
    pathId = "money-basics";
  } else if (/(python|program|programar|c[oó]digo|code|software)/.test(text)) {
    pathId = "python-expense-tracker";
  } else if (/(web|website|p[aá]gina|digital|app)/.test(text)) {
    pathId = "web-productivity-app";
  } else if (/(\bai\b|artificial|inteligencia artificial|machine learning|datos)/.test(text)) {
    pathId = "ai-data-analyzer";
  }
  if (pathId) {
    const built = buildFromPath(pathId, goal, experience, minutesPerDay, lang);
    if (built) return built;
  }
  return buildGeneric(goal, experience, minutesPerDay, lang);
}

export function BlueprintBuilder({ lang }: { lang: Lang }) {
  const es = lang === "es";
  const [goal, setGoal] = useState("");
  const [experience, setExperience] = useState("none");
  const [minutesPerDay, setMinutesPerDay] = useState(30);
  const [result, setResult] = useState<Blueprint | null>(null);
  const [error, setError] = useState<string | null>(null);

  const examples = es
    ? [
        "Quiero aprender inglés para conseguir un trabajo remoto",
        "Quiero entender matemáticas desde cero",
        "Quiero empezar un negocio pequeño",
        "Quiero aprender programación y crear aplicaciones",
      ]
    : [
        "I want to learn English to get a remote job",
        "I want to understand mathematics from zero",
        "I want to start a small business",
        "I want to learn programming and build applications",
      ];

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const cleanGoal = goal.trim();
    if (cleanGoal.length < 6) {
      setError(es ? "Escribe al menos una frase corta sobre lo que quieres lograr." : "Write at least one short sentence about what you want to achieve.");
      return;
    }
    const generated = generateBlueprint(cleanGoal, experience, minutesPerDay, lang);
    if (!isBlueprint(generated)) {
      setError(es ? "No se pudo crear un plan válido. Intenta otra vez." : "Could not create a valid plan. Please try again.");
      return;
    }
    setResult(generated);
  }

  const levelOptions = [
    { value: "none", label: es ? "Empiezo desde cero" : "Starting from zero" },
    { value: "some", label: es ? "Tengo algo de experiencia" : "I have some experience" },
    { value: "confident", label: es ? "Me siento con confianza" : "I feel confident" },
  ];

  return (
    <div className="stack-lg">
      <form className="ui-card stack" onSubmit={submit}>
        <div className="field">
          <label className="label" htmlFor="blueprint-goal">
            {es ? "¿Qué quieres lograr?" : "What do you want to achieve?"}
          </label>
          <textarea
            className="textarea"
            id="blueprint-goal"
            rows={3}
            value={goal}
            onChange={(event) => setGoal(event.target.value)}
            placeholder={es ? "Describe tu meta con tus propias palabras" : "Describe your goal in your own words"}
          />
          <p className="hint">
            {es
              ? "Una o dos frases son suficientes. No necesitas saber el nombre de la materia."
              : "One or two sentences are enough. You do not need to know the subject name."}
          </p>
        </div>

        <div className="form-section" style={{ padding: 0, border: 0 }}>
          <p className="label" style={{ marginBottom: "0.45rem" }}>
            {es ? "Ejemplos para empezar" : "Examples to start"}
          </p>
          <div className="filter-chips">
            {examples.map((example) => (
              <button key={example} type="button" className="filter-chip" onClick={() => setGoal(example)}>
                {example}
              </button>
            ))}
          </div>
        </div>

        <div className="two-col">
          <div className="field">
            <label className="label" htmlFor="blueprint-experience">
              {es ? "Tu nivel actual" : "Your current level"}
            </label>
            <select
              className="select"
              id="blueprint-experience"
              value={experience}
              onChange={(event) => setExperience(event.target.value)}
            >
              {levelOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="blueprint-time">
              {es ? "Tiempo disponible al día" : "Time available per day"}
            </label>
            <select
              className="select"
              id="blueprint-time"
              value={minutesPerDay}
              onChange={(event) => setMinutesPerDay(Number(event.target.value))}
            >
              <option value={15}>15 {es ? "minutos" : "minutes"}</option>
              <option value={30}>30 {es ? "minutos" : "minutes"}</option>
              <option value={45}>45 {es ? "minutos" : "minutes"}</option>
              <option value={60}>1 {es ? "hora" : "hour"}</option>
              <option value={120}>2 {es ? "horas" : "hours"}</option>
            </select>
          </div>
        </div>

        {error ? <p className="banner banner-danger" role="alert">{error}</p> : null}

        <div className="row" style={{ flexWrap: "wrap" }}>
          <button className="btn btn-primary" type="submit">
            <Sparkles size={16} aria-hidden="true" /> {es ? "Crear mi plan de aprendizaje" : "Create my learning blueprint"}
          </button>
          <Link className="btn btn-quiet" href="/paths">
            {es ? "Saltar y explorar rutas" : "Skip and explore paths"}
          </Link>
        </div>
      </form>

      {result ? (
        <article className="blueprint-result stack" aria-live="polite">
          <header className="stack" style={{ gap: "0.4rem" }}>
            <p className="eyebrow">{es ? "Mi plan de aprendizaje" : "My learning blueprint"}</p>
            <h2 style={{ fontSize: "1.55rem" }}>{result.objective}</h2>
            <div className="row" style={{ flexWrap: "wrap", gap: "0.4rem" }}>
              <span className="badge badge-ok">{result.level}</span>
              <span className="badge">{es ? `Aprox. ${result.weeks} semanas` : `About ${result.weeks} weeks`}</span>
              {result.pathTitle ? <span className="badge badge-warm">{result.pathTitle}</span> : null}
            </div>
            <p className="small muted">{result.note}</p>
          </header>

          <section className="stack" style={{ gap: "0.4rem" }}>
            <h3 style={{ fontSize: "1.15rem" }}>{es ? "Habilidades a adquirir" : "Skills to acquire"}</h3>
            <div className="row" style={{ flexWrap: "wrap", gap: "0.4rem" }}>
              {result.skills.map((skill) => (
                <span className="badge" key={skill}>{skill}</span>
              ))}
            </div>
          </section>

          <section className="stack">
            <h3 style={{ fontSize: "1.15rem" }}>{es ? "Etapas del plan" : "Learning stages"}</h3>
            <ol className="blueprint-stages">
              {result.stages.map((stage, index) => (
                <li key={index} className="blueprint-stage">
                  <div className="row-between" style={{ alignItems: "flex-start", gap: "0.5rem" }}>
                    <strong>{stage.title}</strong>
                    <span className="tiny muted" style={{ whiteSpace: "nowrap" }}>
                      {stage.time} {es ? "min" : "min"}
                    </span>
                  </div>
                  <p className="small muted" style={{ marginTop: "0.3rem" }}>
                    <strong style={{ color: "var(--ink-2)" }}>{es ? "Teoría:" : "Theory:"}</strong> {stage.theory}
                  </p>
                  <p className="small muted" style={{ marginTop: "0.25rem" }}>
                    <strong style={{ color: "var(--ink-2)" }}>{es ? "Práctica:" : "Practice:"}</strong> {stage.project}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <section className="stack" style={{ gap: "0.45rem" }}>
            <h3 style={{ fontSize: "1.15rem" }}>{es ? "Proyecto final demostrable" : "Final demonstrable project"}</h3>
            <p className="banner">{result.finalProject}</p>
          </section>

          <section className="stack" style={{ gap: "0.45rem" }}>
            <h3 style={{ fontSize: "1.15rem" }}>{es ? "Recursos gratuitos verificados" : "Verified free resources"}</h3>
            <ul className="blueprint-resources">
              {result.resources.map((resource) => (
                <li key={resource.url}>
                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontWeight: 600, color: "var(--forest)" }}
                  >
                    {resource.title} <ExternalLink size={13} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px" }} />
                  </a>
                  <span className="tiny muted"> · {resource.source}</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="row" style={{ flexWrap: "wrap" }}>
            {result.pathId ? (
              <Link className="btn btn-primary" href={`/paths/${result.pathId}`}>
                {es ? "Abrir esta ruta" : "Open this path"} <ArrowRight size={16} aria-hidden="true" />
              </Link>
            ) : (
              <Link className="btn btn-primary" href="/paths">
                {es ? "Ver rutas disponibles" : "See available paths"} <ArrowRight size={16} aria-hidden="true" />
              </Link>
            )}
            <Link className="btn btn-quiet" href="/resources">
              {es ? "Ver todos los recursos" : "Browse all resources"}
            </Link>
          </div>
        </article>
      ) : null}
    </div>
  );
}
