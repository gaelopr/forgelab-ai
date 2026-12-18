import type { Localized } from "@/lib/i18n";

/**
 * Openlearn KnowledgeMap.
 * Concepts are connected by prerequisite edges. A milestone link is only an
 * evidence source: finishing a lesson does not by itself mark a concept as
 * mastered. The mastery estimate is calculated in src/lib/adaptive.ts.
 */
export interface KnowledgeConcept {
  id: string;
  label: Localized;
  summary: Localized;
  subject: string;
  prerequisites: string[];
  pathId?: string;
  milestoneIds?: string[];
  skillIds?: string[];
}

export interface KnowledgeSubject {
  id: string;
  label: Localized;
  description: Localized;
  pathId?: string;
}

const bi = (en: string, es: string): Localized => ({ en, es });

export const KNOWLEDGE_SUBJECTS: KnowledgeSubject[] = [
  {
    id: "mathematics",
    label: bi("Mathematics", "Matemáticas"),
    description: bi(
      "Number sense, proportional reasoning and algebra. Some concepts link to published budget practice; others are planned.",
      "Sentido numérico, razonamiento proporcional y álgebra. Algunos conceptos enlazan con práctica publicada de presupuesto; otros están planificados."
    ),
    pathId: "mathematics-daily-decisions",
  },
  {
    id: "finance",
    label: bi("Money and budgeting", "Dinero y presupuesto"),
    description: bi(
      "Plan a month, use percentages and build a small savings buffer.",
      "Planifica un mes, usa porcentajes y crea un pequeño fondo de ahorro."
    ),
    pathId: "money-basics",
  },
  {
    id: "english",
    label: bi("English for work", "Inglés para el trabajo"),
    description: bi(
      "Read short notices, write clear emails and introduce your skills.",
      "Lee avisos cortos, escribe correos claros y presenta tus habilidades."
    ),
    pathId: "english-for-work",
  },
  {
    id: "programming",
    label: bi("Programming with Python", "Programación con Python"),
    description: bi(
      "From one stored value to a program that saves data safely.",
      "Desde un valor guardado hasta un programa que guarda datos con seguridad."
    ),
    pathId: "python-expense-tracker",
  },
  {
    id: "web",
    label: bi("Web development", "Desarrollo web"),
    description: bi(
      "Structure, layout, interaction and storage for a small web app.",
      "Estructura, diseño, interacción y almacenamiento para una app web pequeña."
    ),
    pathId: "web-productivity-app",
  },
  {
    id: "ai",
    label: bi("Data and prediction", "Datos y predicción"),
    description: bi(
      "Describe data, clean it, fit a simple line and measure error.",
      "Describe datos, límpialos, ajusta una recta simple y mide el error."
    ),
    pathId: "ai-data-analyzer",
  },
];

export const KNOWLEDGE_CONCEPTS: KnowledgeConcept[] = [
  // Mathematics
  {
    id: "math-add-subtract",
    label: bi("Addition and subtraction", "Suma y resta"),
    summary: bi("Combine and compare quantities accurately.", "Combina y compara cantidades con precisión."),
    subject: "math",
    prerequisites: [],
    pathId: "mathematics-daily-decisions",
    milestoneIds: ["math-m1"],
  },
  {
    id: "math-multiply-divide",
    label: bi("Multiplication and division", "Multiplicación y división"),
    summary: bi("Scale quantities and share them equally.", "Escala cantidades y repártelas en partes iguales."),
    subject: "math",
    prerequisites: ["math-add-subtract"],
    pathId: "mathematics-daily-decisions",
    milestoneIds: ["math-m2"],
  },
  {
    id: "math-decimals",
    label: bi("Decimals and money", "Decimales y dinero"),
    summary: bi("Read and calculate with values that have cents.", "Lee y calcula con valores que tienen centavos."),
    subject: "math",
    prerequisites: ["math-add-subtract"],
    pathId: "mathematics-daily-decisions",
    milestoneIds: ["math-m1", "math-m2"],
  },
  {
    id: "math-fractions",
    label: bi("Fractions", "Fracciones"),
    summary: bi("Represent parts of a whole and compare them.", "Representa partes de un todo y compáralas."),
    subject: "math",
    prerequisites: ["math-multiply-divide"],
  },
  {
    id: "math-percentages",
    label: bi("Percentages", "Porcentajes"),
    summary: bi("Find a part of a total and compare proportions.", "Encuentra una parte de un total y compara proporciones."),
    subject: "math",
    prerequisites: ["math-decimals", "math-multiply-divide"],
    pathId: "mathematics-daily-decisions",
    milestoneIds: ["math-m3", "math-m4"],
  },
  {
    id: "math-ratios",
    label: bi("Ratios and proportion", "Razones y proporción"),
    summary: bi("Compare two quantities and scale a recipe or plan.", "Compara dos cantidades y escala una receta o un plan."),
    subject: "math",
    prerequisites: ["math-fractions", "math-percentages"],
  },
  {
    id: "math-algebra",
    label: bi("Algebra", "Álgebra"),
    summary: bi("Use letters for unknown quantities.", "Usa letras para cantidades desconocidas."),
    subject: "math",
    prerequisites: ["math-ratios"],
  },
  {
    id: "math-equations",
    label: bi("Equations", "Ecuaciones"),
    summary: bi("Solve for an unknown using inverse operations.", "Resuelve una incógnita con operaciones inversas."),
    subject: "math",
    prerequisites: ["math-algebra"],
  },
  {
    id: "math-functions",
    label: bi("Functions", "Funciones"),
    summary: bi("Describe how one quantity changes with another.", "Describe cómo cambia una cantidad con otra."),
    subject: "math",
    prerequisites: ["math-equations"],
  },
  {
    id: "math-geometry",
    label: bi("Geometry in daily life", "Geometría en la vida diaria"),
    summary: bi("Measure lengths, areas and angles in real spaces.", "Mide longitudes, áreas y ángulos en espacios reales."),
    subject: "math",
    prerequisites: ["math-multiply-divide", "math-fractions"],
  },

  // Finance
  {
    id: "fin-income-expenses",
    label: bi("Income and expenses", "Ingresos y gastos"),
    summary: bi("Separate money coming in from money going out.", "Separa el dinero que entra del que sale."),
    subject: "finance",
    prerequisites: [],
    pathId: "money-basics",
    milestoneIds: ["fin-m1"],
    skillIds: ["fin-budget"],
  },
  {
    id: "fin-budgeting",
    label: bi("Monthly budgeting", "Presupuesto mensual"),
    summary: bi("Plan a month with totals that balance.", "Planifica un mes con totales que cuadren."),
    subject: "finance",
    prerequisites: ["fin-income-expenses", "math-add-subtract"],
    pathId: "money-basics",
    milestoneIds: ["fin-m1"],
    skillIds: ["fin-budget"],
  },
  {
    id: "fin-percent-planning",
    label: bi("Percentage planning", "Planificación con porcentajes"),
    summary: bi("Use a percentage guide to divide income.", "Usa una guía de porcentajes para repartir ingresos."),
    subject: "finance",
    prerequisites: ["fin-budgeting", "math-percentages"],
    pathId: "money-basics",
    milestoneIds: ["fin-m2"],
    skillIds: ["fin-percent"],
  },
  {
    id: "fin-savings-goal",
    label: bi("Savings goal plan", "Plan de meta de ahorro"),
    summary: bi("Turn a goal into a monthly amount.", "Convierte una meta en una cantidad mensual."),
    subject: "finance",
    prerequisites: ["fin-budgeting"],
    pathId: "money-basics",
    milestoneIds: ["fin-m2"],
    skillIds: ["fin-save"],
  },
  {
    id: "fin-emergency-fund",
    label: bi("Buffer for surprises", "Fondo para imprevistos"),
    summary: bi("Prepare a small plan for an unexpected cost.", "Prepara un plan pequeño para un gasto inesperado."),
    subject: "finance",
    prerequisites: ["fin-savings-goal"],
    pathId: "money-basics",
    milestoneIds: ["fin-m2"],
    skillIds: ["fin-save"],
  },

  // English
  {
    id: "eng-notice-reading",
    label: bi("Read a short notice", "Leer un aviso corto"),
    summary: bi("Find the topic, the request and the date in a short text.", "Encuentra el tema, la petición y la fecha en un texto corto."),
    subject: "english",
    prerequisites: [],
    pathId: "english-for-work",
    milestoneIds: ["eng-m1", "eng-m2"],
    skillIds: ["eng-read"],
  },
  {
    id: "eng-email-parts",
    label: bi("Parts of a work email", "Partes de un correo de trabajo"),
    summary: bi("Subject, greeting, reason, question and closing.", "Asunto, saludo, motivo, pregunta y cierre."),
    subject: "english",
    prerequisites: ["eng-notice-reading"],
    pathId: "english-for-work",
    milestoneIds: ["eng-m1"],
    skillIds: ["eng-email"],
  },
  {
    id: "eng-question-forms",
    label: bi("Clear question forms", "Formas claras de preguntar"),
    summary: bi("Ask one direct question that is easy to answer.", "Haz una pregunta directa y fácil de responder."),
    subject: "english",
    prerequisites: ["eng-email-parts"],
    pathId: "english-for-work",
    milestoneIds: ["eng-m1"],
    skillIds: ["eng-email"],
  },
  {
    id: "eng-work-intro",
    label: bi("Introduce your skills", "Presentar tus habilidades"),
    summary: bi("Say who you are, what you can do and what you want.", "Di quién eres, qué puedes hacer y qué quieres."),
    subject: "english",
    prerequisites: ["eng-notice-reading"],
    pathId: "english-for-work",
    milestoneIds: ["eng-m2"],
    skillIds: ["eng-intro"],
  },
  {
    id: "eng-short-sentences",
    label: bi("Short, clear sentences", "Oraciones cortas y claras"),
    summary: bi("Keep one idea in each sentence.", "Mantén una idea en cada oración."),
    subject: "english",
    prerequisites: ["eng-work-intro"],
    pathId: "english-for-work",
    milestoneIds: ["eng-m1", "eng-m2"],
    skillIds: ["eng-email", "eng-intro"],
  },

  // Programming
  {
    id: "prog-variables",
    label: bi("Variables", "Variables"),
    summary: bi("Store a value under a name.", "Guarda un valor bajo un nombre."),
    subject: "programming",
    prerequisites: [],
    pathId: "python-expense-tracker",
    milestoneIds: ["py-m1"],
    skillIds: ["py-variables"],
  },
  {
    id: "prog-data-types",
    label: bi("Data types and rounding", "Tipos de datos y redondeo"),
    summary: bi("Choose text, whole numbers or decimals on purpose.", "Elige texto, enteros o decimales a propósito."),
    subject: "programming",
    prerequisites: ["prog-variables"],
    pathId: "python-expense-tracker",
    milestoneIds: ["py-m1"],
    skillIds: ["py-variables"],
  },
  {
    id: "prog-functions",
    label: bi("Functions and return", "Funciones y retorno"),
    summary: bi("Name a block of work and send a value back.", "Nombra un bloque de trabajo y devuelve un valor."),
    subject: "programming",
    prerequisites: ["prog-data-types"],
    pathId: "python-expense-tracker",
    milestoneIds: ["py-m2"],
    skillIds: ["py-control"],
  },
  {
    id: "prog-conditions",
    label: bi("Conditions", "Condiciones"),
    summary: bi("Choose a path when a test is true or false.", "Elige un camino cuando una prueba es verdadera o falsa."),
    subject: "programming",
    prerequisites: ["prog-data-types"],
    pathId: "python-expense-tracker",
    milestoneIds: ["py-m2"],
    skillIds: ["py-control"],
  },
  {
    id: "prog-lists",
    label: bi("Lists", "Listas"),
    summary: bi("Keep many values in order.", "Guarda muchos valores en orden."),
    subject: "programming",
    prerequisites: ["prog-variables"],
    pathId: "python-expense-tracker",
    milestoneIds: ["py-m3"],
    skillIds: ["py-collections"],
  },
  {
    id: "prog-dicts",
    label: bi("Dictionaries", "Diccionarios"),
    summary: bi("Map a key such as a category to a value.", "Relaciona una clave como una categoría con un valor."),
    subject: "programming",
    prerequisites: ["prog-lists"],
    pathId: "python-expense-tracker",
    milestoneIds: ["py-m3"],
    skillIds: ["py-collections"],
  },
  {
    id: "prog-loops",
    label: bi("Loops and accumulation", "Bucles y acumulación"),
    summary: bi("Visit each item once and build a running total.", "Visita cada elemento una vez y construye un total."),
    subject: "programming",
    prerequisites: ["prog-lists", "prog-dicts", "prog-conditions"],
    pathId: "python-expense-tracker",
    milestoneIds: ["py-m3"],
    skillIds: ["py-collections"],
  },
  {
    id: "prog-files",
    label: bi("Files and JSON", "Archivos y JSON"),
    summary: bi("Save structured data so it survives a restart.", "Guarda datos estructurados para que sobrevivan al reinicio."),
    subject: "programming",
    prerequisites: ["prog-dicts", "prog-functions"],
    pathId: "python-expense-tracker",
    milestoneIds: ["py-m4"],
    skillIds: ["py-files"],
  },
  {
    id: "prog-errors",
    label: bi("Handling errors", "Manejo de errores"),
    summary: bi("Catch a specific failure and keep the program useful.", "Captura un fallo específico y mantén útil el programa."),
    subject: "programming",
    prerequisites: ["prog-files"],
    pathId: "python-expense-tracker",
    milestoneIds: ["py-m4"],
    skillIds: ["py-files"],
  },

  // Web
  {
    id: "web-semantics",
    label: bi("Semantic HTML", "HTML semántico"),
    summary: bi("Use elements that describe the role of content.", "Usa elementos que describen el rol del contenido."),
    subject: "web",
    prerequisites: [],
    pathId: "web-productivity-app",
    milestoneIds: ["web-m1"],
    skillIds: ["web-html"],
  },
  {
    id: "web-labels",
    label: bi("Labels and announcements", "Etiquetas y anuncios"),
    summary: bi("Connect every input to a label and announce updates.", "Conecta cada entrada a una etiqueta y anuncia cambios."),
    subject: "web",
    prerequisites: ["web-semantics"],
    pathId: "web-productivity-app",
    milestoneIds: ["web-m1"],
    skillIds: ["web-html"],
  },
  {
    id: "web-layout",
    label: bi("Flexible layout and spacing", "Diseño flexible y espaciado"),
    summary: bi("Use flex, gap and readable spacing.", "Usa flex, gap y un espaciado legible."),
    subject: "web",
    prerequisites: ["web-semantics"],
    pathId: "web-productivity-app",
    milestoneIds: ["web-m2"],
    skillIds: ["web-css"],
  },
  {
    id: "web-responsive",
    label: bi("Small-screen design", "Diseño para pantallas pequeñas"),
    summary: bi("Make controls usable at 360 pixels and with touch.", "Haz los controles usables a 360 píxeles y con tacto."),
    subject: "web",
    prerequisites: ["web-layout"],
    pathId: "web-productivity-app",
    milestoneIds: ["web-m2"],
    skillIds: ["web-css"],
  },
  {
    id: "web-dom",
    label: bi("DOM and events", "DOM y eventos"),
    summary: bi("Update the page when a person acts.", "Actualiza la página cuando una persona actúa."),
    subject: "web",
    prerequisites: ["web-labels", "web-responsive"],
    pathId: "web-productivity-app",
    milestoneIds: ["web-m3"],
    skillIds: ["web-dom"],
  },
  {
    id: "web-storage",
    label: bi("Local storage and JSON", "Almacenamiento local y JSON"),
    summary: bi("Keep tasks after a refresh and handle damaged data.", "Conserva tareas tras recargar y maneja datos dañados."),
    subject: "web",
    prerequisites: ["web-dom"],
    pathId: "web-productivity-app",
    milestoneIds: ["web-m4"],
    skillIds: ["web-state"],
  },

  // AI and data
  {
    id: "ai-summary-stats",
    label: bi("Mean and median", "Media y mediana"),
    summary: bi("Summarise a data set and notice outliers.", "Resume un conjunto de datos y detecta valores atípicos."),
    subject: "ai",
    prerequisites: [],
    pathId: "ai-data-analyzer",
    milestoneIds: ["ai-m1"],
    skillIds: ["ai-stats"],
  },
  {
    id: "ai-cleaning",
    label: bi("Cleaning data", "Limpieza de datos"),
    summary: bi("Convert values and remove rows that cannot be trusted.", "Convierte valores y elimina filas que no son confiables."),
    subject: "ai",
    prerequisites: ["ai-summary-stats"],
    pathId: "ai-data-analyzer",
    milestoneIds: ["ai-m2"],
    skillIds: ["ai-cleaning"],
  },
  {
    id: "ai-regression",
    label: bi("Line of best fit", "Recta de mejor ajuste"),
    summary: bi("Estimate a slope and intercept from data.", "Estima una pendiente y una intersección a partir de datos."),
    subject: "ai",
    prerequisites: ["ai-cleaning", "math-equations"],
    pathId: "ai-data-analyzer",
    milestoneIds: ["ai-m3"],
    skillIds: ["ai-regression"],
  },
  {
    id: "ai-evaluation",
    label: bi("Measuring model error", "Medir el error del modelo"),
    summary: bi("Use RMSE to describe how far predictions are from data.", "Usa RMSE para describir qué tan lejos están las predicciones de los datos."),
    subject: "ai",
    prerequisites: ["ai-regression"],
    pathId: "ai-data-analyzer",
    milestoneIds: ["ai-m4"],
    skillIds: ["ai-evaluation"],
  },
];

export function conceptById(id: string): KnowledgeConcept | undefined {
  return KNOWLEDGE_CONCEPTS.find((concept) => concept.id === id);
}

export function subjectById(id: string): KnowledgeSubject | undefined {
  return KNOWLEDGE_SUBJECTS.find((subject) => subject.id === id);
}