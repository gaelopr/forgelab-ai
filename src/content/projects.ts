import type { Localized } from "@/lib/i18n";

export type RubricCriterionId =
  | "understanding"
  | "correctness"
  | "application"
  | "problem_solving"
  | "communication"
  | "completeness";

export interface RubricCriterion {
  id: RubricCriterionId;
  label: Localized;
  description: Localized;
  weight: number;
  auto?: "deliverable" | "reflection" | "milestones";
}

export interface ProjectBrief2 {
  projectId: string;
  category: Localized;
  difficulty: Localized;
  estimatedMinutes: number;
  materials: Localized[];
  steps: Localized[];
  reflection: Localized[];
  rubric: RubricCriterion[];
  subjectiveNote?: Localized;
}

const bi = (en: string, es: string): Localized => ({ en, es });

const baseRubric = (extra?: Partial<Record<RubricCriterionId, { description?: Localized; auto?: RubricCriterion["auto"] }>>): RubricCriterion[] => [
  {
    id: "understanding",
    label: bi("Understanding", "Comprensión"),
    description:
      extra?.understanding?.description ??
      bi("Explains the main idea in your own words and why it works.", "Explica la idea principal con tus palabras y por qué funciona."),
    weight: 20,
    auto: extra?.understanding?.auto,
  },
  {
    id: "correctness",
    label: bi("Correctness", "Corrección"),
    description:
      extra?.correctness?.description ??
      bi("The result or method is accurate for the cases you describe.", "El resultado o método es correcto para los casos que describes."),
    weight: 20,
    auto: extra?.correctness?.auto ?? "milestones",
  },
  {
    id: "application",
    label: bi("Practical application", "Aplicación práctica"),
    description:
      extra?.application?.description ??
      bi("The work can be used for the real problem in the project.", "El trabajo se puede usar para el problema real del proyecto."),
    weight: 20,
    auto: extra?.application?.auto,
  },
  {
    id: "problem_solving",
    label: bi("Problem-solving", "Resolución de problemas"),
    description:
      extra?.problem_solving?.description ??
      bi("Shows how you handled a difficulty or a limit.", "Muestra cómo manejaste una dificultad o un límite."),
    weight: 15,
    auto: extra?.problem_solving?.auto,
  },
  {
    id: "communication",
    label: bi("Communication", "Comunicación"),
    description:
      extra?.communication?.description ??
      bi("Another person can follow your work and reflection.", "Otra persona puede seguir tu trabajo y tu reflexión."),
    weight: 15,
    auto: extra?.communication?.auto ?? "reflection",
  },
  {
    id: "completeness",
    label: bi("Completeness", "Completitud"),
    description:
      extra?.completeness?.description ??
      bi("All milestones are finished and the deliverable is present.", "Todos los hitos están terminados y el entregable está presente."),
    weight: 10,
    auto: extra?.completeness?.auto ?? "deliverable",
  },
];

export const PROJECT_BRIEFS: ProjectBrief2[] = [
  {
    projectId: "money-monthly-budget",
    category: bi("Finance · Personal budgeting", "Finanzas · Presupuesto personal"),
    difficulty: bi("Beginner", "Principiante"),
    estimatedMinutes: 45,
    materials: [
      bi("Paper or a notes app", "Papel o una app de notas"),
      bi("Your real income and expense numbers (or close estimates)", "Tus ingresos y gastos reales (o estimaciones cercanas)"),
    ],
    steps: [
      bi("List your monthly income and at least three expenses.", "Anota tus ingresos mensuales y al menos tres gastos."),
      bi("Add the expenses and subtract them from income.", "Suma los gastos y réstalos de los ingresos."),
      bi("Choose a small percentage for savings and one specific goal.", "Elige un porcentaje pequeño para ahorrar y una meta concreta."),
      bi("Write one plan for an unexpected cost.", "Escribe un plan para un gasto inesperado."),
    ],
    reflection: [
      bi("Which number surprised you most?", "¿Qué número te sorprendió más?"),
      bi("What would you change if your income drops next month?", "¿Qué cambiarías si tu ingreso baja el próximo mes?"),
    ],
    rubric: baseRubric({
      application: {
        description: bi("The budget uses real or realistic numbers and gives a workable next step.", "El presupuesto usa números reales o realistas y da un siguiente paso viable."),
      },
    }),
    subjectiveNote: bi(
      "A budget depends on your life. The rubric checks clarity and reasoning, not whether your spending matches someone else's.",
      "Un presupuesto depende de tu vida. La rúbrica revisa claridad y razonamiento, no si tus gastos coinciden con los de otra persona.",
    ),
  },
  {
    projectId: "english-work-pack",
    category: bi("English · Professional writing", "Inglés · Escritura profesional"),
    difficulty: bi("Beginner", "Principiante"),
    estimatedMinutes: 40,
    materials: [
      bi("A notes app or paper", "Una app de notas o papel"),
      bi("A real or imagined job notice", "Un aviso de trabajo real o imaginado"),
    ],
    steps: [
      bi("Write a short email with a subject, reason and one question.", "Escribe un correo corto con asunto, motivo y una pregunta."),
      bi("Write a three-part introduction about your skills and goal.", "Escribe una presentación de tres partes sobre tus habilidades y meta."),
      bi("Read both texts aloud and shorten any sentence that is hard to say.", "Lee ambos textos en voz alta y acorta cualquier oración difícil de decir."),
    ],
    reflection: [
      bi("Which English phrase will you reuse at work?", "¿Qué frase en inglés volverás a usar en el trabajo?"),
      bi("What part was hardest, and how did you simplify it?", "¿Qué parte fue más difícil y cómo la simplificaste?"),
    ],
    rubric: baseRubric({
      correctness: {
        description: bi("Sentences are understandable and the email includes its five parts.", "Las oraciones se entienden y el correo incluye sus cinco partes."),
        auto: "milestones",
      },
      communication: {
        description: bi("The reader can find the request, your skill and your goal quickly.", "Quien lee encuentra rápido la petición, tu habilidad y tu meta."),
        auto: "reflection",
      },
    }),
    subjectiveNote: bi(
      "Language allows different correct answers. The rubric looks for clarity and purpose, not one exact wording.",
      "El idioma permite distintas respuestas correctas. La rúbrica busca claridad y propósito, no una redacción exacta.",
    ),
  },
  {
    projectId: "py-expense-tracker",
    category: bi("Programming · Python tool", "Programación · Herramienta en Python"),
    difficulty: bi("Beginner", "Principiante"),
    estimatedMinutes: 160,
    materials: [
      bi("This workspace and a way to run Python on your device", "Este espacio de trabajo y una forma de ejecutar Python en tu dispositivo"),
      bi("A real or sample list of expenses", "Una lista real o de ejemplo de gastos"),
    ],
    steps: [
      bi("Store one expense and format the weekly total to two decimals.", "Guarda un gasto y formatea el total semanal a dos decimales."),
      bi("Add a validation function that rejects amounts that are not positive.", "Agrega una función de validación que rechace montos no positivos."),
      bi("Total expenses by category with a dictionary and a loop.", "Suma gastos por categoría con un diccionario y un bucle."),
      bi("Save and load the data as JSON, handling a missing or damaged file.", "Guarda y carga los datos como JSON, manejando un archivo faltante o dañado."),
      bi("Run the final file on your device and record one test result in your reflection.", "Ejecuta el archivo final en tu dispositivo y anota un resultado de prueba en tu reflexión."),
    ],
    reflection: [
      bi("What bug or limit did you find when you tested your program?", "¿Qué error o límite encontraste al probar tu programa?"),
      bi("How would you explain one function to a new learner?", "¿Cómo explicarías una función a una persona que empieza?"),
    ],
    rubric: baseRubric({
      correctness: {
        description: bi("Amounts are positive, totals are rounded and saved data loads again.", "Los montos son positivos, los totales se redondean y los datos guardados se cargan otra vez."),
        auto: "milestones",
      },
      problem_solving: {
        description: bi("The program handles a missing or broken data file without crashing.", "El programa maneja un archivo faltante o dañado sin fallar."),
      },
    }),
  },
  {
    projectId: "web-focus-board",
    category: bi("Technology · Web app", "Tecnología · Aplicación web"),
    difficulty: bi("Beginner", "Principiante"),
    estimatedMinutes: 180,
    materials: [
      bi("The project workspace in this browser", "El espacio de proyectos en este navegador"),
      bi("No paid tools or hosting required", "No se necesitan herramientas pagadas ni alojamiento"),
    ],
    steps: [
      bi("Structure the page with header, main, a labelled form and a list.", "Estructura la página con header, main, un formulario etiquetado y una lista."),
      bi("Style it for a 360 pixel screen with tap targets of at least 44 pixels.", "Diseña para una pantalla de 360 píxeles con áreas táctiles de al menos 44 píxeles."),
      bi("Add JavaScript to create tasks and mark them done.", "Agrega JavaScript para crear tareas y marcarlas como hechas."),
      bi("Save tasks with localStorage and recover from damaged saved data.", "Guarda tareas con localStorage y recupérate de datos guardados dañados."),
      bi("Test with the keyboard only and with a narrow browser window.", "Prueba solo con teclado y con una ventana estrecha."),
    ],
    reflection: [
      bi("Which accessibility choice made the biggest difference?", "¿Qué decisión de accesibilidad hizo la mayor diferencia?"),
      bi("What would you add next, and what would you leave out to keep it light?", "¿Qué agregarías después y qué dejarías fuera para mantenerla ligera?"),
    ],
    rubric: baseRubric({
      application: {
        description: bi("The board works offline in a browser and at 360 pixels wide.", "El tablero funciona sin conexión en un navegador y a 360 píxeles de ancho."),
      },
      problem_solving: {
        description: bi("A damaged saved value does not stop the app from opening.", "Un valor guardado dañado no impide abrir la app."),
      },
    }),
  },
  {
    projectId: "ai-house-prices",
    category: bi("Data · Simple prediction model", "Datos · Modelo simple de predicción"),
    difficulty: bi("Intermediate", "Intermedio"),
    estimatedMinutes: 170,
    materials: [
      bi("The project workspace and a browser", "El espacio de proyectos y un navegador"),
      bi("A small data table (you can use the sample data in the lessons)", "Una tabla pequeña de datos (puedes usar los datos de ejemplo de las lecciones)"),
    ],
    steps: [
      bi("Summarise the data with mean and median and note outliers.", "Resume los datos con media y mediana y anota valores atípicos."),
      bi("Clean rows with missing or invalid prices.", "Limpia filas con precios faltantes o inválidos."),
      bi("Fit a line with a slope and intercept.", "Ajusta una recta con pendiente e intersección."),
      bi("Measure RMSE and explain what the number means.", "Mide RMSE y explica qué significa el número."),
      bi("State one limit of your model for real decisions.", "Indica un límite de tu modelo para decisiones reales."),
    ],
    reflection: [
      bi("What pattern did the data show, and what did it not tell you?", "¿Qué patrón mostraron los datos y qué no te dijeron?"),
      bi("Why should a prediction not be treated as a fact?", "¿Por qué una predicción no debe tratarse como un hecho?"),
    ],
    rubric: baseRubric({
      correctness: {
        description: bi("Mean, median, slope and RMSE are calculated correctly for the cleaned data.", "Media, mediana, pendiente y RMSE se calculan correctamente para los datos limpios."),
        auto: "milestones",
      },
      problem_solving: {
        description: bi("The reflection names a real limit of the data or model.", "La reflexión nombra un límite real de los datos o del modelo."),
      },
    }),
  },
];

export function briefForProject(projectId: string): ProjectBrief2 | undefined {
  return PROJECT_BRIEFS.find((item) => item.projectId === projectId);
}

export const RUBRIC_LEVELS: { value: 1 | 2 | 3 | 4; label: Localized }[] = [
  { value: 1, label: bi("Starting", "Inicio") },
  { value: 2, label: bi("Developing", "En desarrollo") },
  { value: 3, label: bi("Good", "Bien") },
  { value: 4, label: bi("Strong", "Sólido") },
];
