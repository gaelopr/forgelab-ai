import type { Localized } from "@/lib/i18n";

export type WorldSlug = "mathematics" | "science" | "reading" | "creativity" | "inventors";

export type WorldKind = "paths" | "studio" | "coming-soon";

export interface WorldConfig {
  slug: WorldSlug;
  kind: WorldKind;
  name: Localized;
  kicker: Localized;
  tagline: Localized;
  /** Real published paths that belong to this world. */
  pathIds: string[];
  /** Planned domains shown honestly as "in development". */
  plannedDomains: string[];
}

export const WORLDS: WorldConfig[] = [
  {
    slug: "mathematics",
    kind: "paths",
    name: { en: "Mathematics Island", es: "Isla de las Matemáticas" },
    kicker: { en: "Numbers, shapes and puzzles", es: "Números, formas y acertijos" },
    tagline: {
      en: "Use numbers to make real decisions: percentages, ratios, recipes and a monthly budget.",
      es: "Usa los números para tomar decisiones reales: porcentajes, razones, recetas y un presupuesto mensual.",
    },
    pathIds: ["mathematics-daily-decisions", "money-basics"],
    plannedDomains: [],
  },
  {
    slug: "science",
    kind: "coming-soon",
    name: { en: "Science Forest", es: "Bosque de la Ciencia" },
    kicker: { en: "Experiments and discoveries", es: "Experimentos y descubrimientos" },
    tagline: {
      en: "Run simple experiments, record what you see and learn to read the results.",
      es: "Haz experimentos sencillos, anota lo que ves y aprende a leer los resultados.",
    },
    pathIds: [],
    plannedDomains: ["science"],
  },
  {
    slug: "reading",
    kind: "paths",
    name: { en: "Reading Kingdom", es: "Reino de la Lectura" },
    kicker: { en: "Stories, words and languages", es: "Historias, palabras e idiomas" },
    tagline: {
      en: "Read, write and speak with confidence in English and Spanish for daily life and work.",
      es: "Lee, escribe y habla con confianza en inglés y español para la vida diaria y el trabajo.",
    },
    pathIds: ["english-for-work", "spanish-for-work"],
    plannedDomains: [],
  },
  {
    slug: "creativity",
    kind: "studio",
    name: { en: "Creative Workshop", es: "Taller Creativo" },
    kicker: { en: "Make something you can show", es: "Crea algo que puedas mostrar" },
    tagline: {
      en: "Build real projects in the workspace, then keep your best work in your portfolio.",
      es: "Construye proyectos reales en el espacio de trabajo y guarda lo mejor en tu portafolio.",
    },
    pathIds: [],
    plannedDomains: [],
  },
  {
    slug: "inventors",
    kind: "paths",
    name: { en: "Inventors Lab", es: "Laboratorio de Inventores" },
    kicker: { en: "Code, data and ideas", es: "Código, datos e ideas" },
    tagline: {
      en: "Build small programs, a useful web app and a data project step by step.",
      es: "Construye pequeños programas, una app web útil y un proyecto de datos paso a paso.",
    },
    pathIds: ["python-expense-tracker", "web-productivity-app", "ai-data-analyzer"],
    plannedDomains: ["technology"],
  },
];

export function getWorld(slug: string): WorldConfig | undefined {
  return WORLDS.find((world) => world.slug === slug);
}
