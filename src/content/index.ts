import { pythonPath } from "./python";
import { webPath } from "./web";
import { aiPath } from "./ai";
import { financePath } from "./finance";
import { englishPath } from "./english";
import { mathPath } from "./math";
import { spanishPath } from "./spanish";
import type { LearningPath, PlannedPath } from "./types";
// Only paths with complete, validated stages are published.
export const paths: LearningPath[] = [
  financePath,
  englishPath,
  spanishPath,
  mathPath,
  pythonPath,
  webPath,
  aiPath,
];

/**
 * Paths we have not finished writing. They are shown as "in development"
 * and cannot be opened. We do not publish a path until every milestone has theory,
 * a hands-on task and validation.
 */
export const plannedPaths: PlannedPath[] = [
  // DEPARTMENT A — MATHEMATICS
  {
    domain: "mathematics",
    title: { en: "Mathematics for daily decisions", es: "Matemáticas para decisiones diarias" },
    tagline: {
      en: "Percentages, interest and proportional reasoning through a household budget project.",
      es: "Porcentajes, interés y razonamiento proporcional con un proyecto de presupuesto familiar.",
    },
  },
  // DEPARTMENT B — SCIENCE
  {
    domain: "science",
    title: { en: "Scientific method and data analysis", es: "Método científico y análisis de datos" },
    tagline: {
      en: "Run experiments, record data and interpret results.",
      es: "Realiza experimentos, registra datos e interpreta resultados.",
    },
  },
  // DEPARTMENT D — BUSINESS AND FINANCE
  {
    domain: "business",
    title: { en: "Business fundamentals", es: "Fundamentos de negocios" },
    tagline: {
      en: "Test a business idea with a canvas, a price and five real customers.",
      es: "Prueba una idea de negocio con un lienzo, un precio y cinco clientes reales.",
    },
  },
  // DEPARTMENT E — TECHNOLOGY
  {
    domain: "technology",
    title: { en: "Digital literacy and computer fundamentals", es: "Alfabetización digital y fundamentos de computación" },
    tagline: {
      en: "Computer basics, web development and data science essentials.",
      es: "Noções básicas de computación, desarrollo web y esenciales de ciencia de datos.",
    },
  },
  // DEPARTMENT F — LIFE AND PROFESSIONAL SKILLS
  {
    domain: "professional-skills",
    title: { en: "Professional skills and career preparation", es: "Habilidades profesionales y preparación de carrera" },
    tagline: {
      en: "Critical thinking, problem-solving and job interview skills.",
      es: "Pensamiento crítico, resolución de problemas y habilidades para entrevistas de trabajo.",
    },
  },
];