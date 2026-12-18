import type { LearningPath } from "./types";

const bi = (en: string, es: string) => ({ en, es });

export const mathPath: LearningPath = {
  id: "mathematics-daily-decisions",
  title: bi("Mathematics for daily decisions", "Matemáticas para decisiones diarias"),
  tagline: bi(
    "Percentages, interest and proportional reasoning through a household budget project.",
    "Porcentajes, interés y razonamiento proporcional con un proyecto de presupuesto familiar."
  ),
  domain: "mathematics",
  level: bi("Beginner", "Principiante"),
  hours: 4,
  skills: [
    {
      id: "math-numbers",
      label: bi("Number sense and operations", "Sentido numérico y operaciones"),
      why: bi(
        "Understand how numbers work and combine them accurately.",
        "Entiende cómo funcionan los números y compúndelos con precisión."
      ),
    },
    {
      id: "math-percentages",
      label: bi("Percentages and proportional reasoning", "Porcentajes y razonamiento proporcional"),
      why: bi(
        "Compare quantities and scale recipes or plans using percentages.",
        "Compara cantidades y escala recetas o planes usando porcentajes."
      ),
    },
    {
      id: "math-budgeting",
      label: bi("Budget planning and financial math", "Planificación presupuestaria y matemática financiera"),
      why: bi(
        "Plan a household budget and make informed spending decisions.",
        "Planifica un presupuesto familiar y toma decisiones de gasto informadas."
      ),
    },
    {
      id: "math-geometry",
      label: bi("Geometry in daily life", "Geometría en la vida diaria"),
      why: bi(
        "Measure lengths, areas and angles in real spaces.",
        "Mide longitudes, áreas y ángulos en espacios reales."
      ),
    },
  ],
  stages: [
    {
      id: "math-stage-1",
      title: bi("Understanding quantities", "Entendiendo cantidades"),
      summary: bi(
        "Learn to combine and compare quantities accurately.",
        "Aprende a combinar y comparar cantidades con precisión."
      ),
      project: {
        id: "math-budget-project",
        title: bi("Household budget project", "Proyecto de presupuesto familiar"),
        problem: bi(
          "You need to plan a monthly budget but don't know where to start.",
          "Necesitas planificar un presupuesto mensual pero no sabes por dónde empezar."
        ),
        objective: bi(
          "List income and expenses, and calculate the balance.",
          "Anota ingresos y gastos y calcula el equilibrio."
        ),
        deliverable: bi(
          "A one-page budget with income, expenses, and balance.",
          "Una página de presupuesto con ingresos, gastos y balance."
        ),
        milestones: [
          {
            id: "math-m1",
            title: bi("Addition and subtraction", "Suma y resta"),
            minutes: 20,
            skills: ["math-numbers"],
            building: bi(
              "Combine and compare quantities accurately.",
              "Combina y compara cantidades con precisión."
            ),
            problem: bi(
              "You have weekly expenses that need to be totaled.",
              "Tienes gastos semanales que necesitan ser totalizados."
            ),
            activation: [
              bi("What is 15 + 27?", "¿Cuánto es 15 + 27?"),
              bi("What is 42 - 18?", "¿Cuánto es 42 - 18?"),
            ],
            theory: [
              {
                heading: bi("Addition and subtraction", "Suma y resta"),
                body: bi(
                  "Combine quantities by addition. Compare quantities by subtraction. Use inverse operations to check your work.",
                  "Combina cantidades por suma. Compara cantidades por resta. Usa operaciones inversas para verificar tu trabajo."
                ),
                example: "15 + 27 = 42; 42 - 27 = 15",
              },
            ],
            guided: [
              bi("Calculate the total of 12 + 18", "Calcula el total de 12 + 18"),
              bi("Find the difference between 45 and 17", "Encuentra la diferencia entre 45 y 17"),
            ],
            handsOn: {
              language: "worksheet",
              instructions: bi(
                "Complete the addition and subtraction practice problems.",
                "Completa los ejercicios de práctica de suma y resta."
              ),
              starter: "12 + 18 = __\n45 - 17 = __",
              solution: "12 + 18 = 30\n45 - 17 = 28",
              checks: [
                {
                  id: "math-m1-a",
                  label: bi("You can add two numbers", "Puedes sumar dos números"),
                  kind: "includes",
                  value: "sum",
                },
                {
                  id: "math-m1-b",
                  label: bi("You can subtract two numbers", "Puedes restar dos números"),
                  kind: "includes",
                  value: "difference",
                },
              ],
            },
            criteria: [
              bi("The total is calculated correctly", "El total se calcula correctamente"),
              bi("The difference is calculated correctly", "La diferencia se calcula correctamente"),
            ],
            reflection: [
              bi("Which operation did you find easier, addition or subtraction?", "¿Qué operación fue más fácil, suma o resta?"),
            ],
            hints: [],
  offline: true,
          },
          {
            id: "math-m2",
            title: bi("Multiplication and division", "Multiplicación y división"),
            minutes: 25,
            skills: ["math-numbers"],
            building: bi(
              "Scale quantities and share them equally.",
              "Escala cantidades y repártelas en partes iguales."
            ),
            problem: bi(
              "You need to split a total amount among several people.",
              "Necesitas dividir una cantidad total entre varias personas."
            ),
            activation: [
              bi("If 5 people share 30 apples, how many does each get?", "Si 5 personas comparten 30 manzanas, ¿cuántas recibe cada una?"),
              bi("What is 6 × 7?", "¿Cuánto es 6 × 7?"),
            ],
            theory: [
              {
                heading: bi("Multiplication and division", "Multiplicación y división"),
                body: bi(
                  "Multiplication scales a quantity. Division shares a quantity equally. They are inverse operations.",
                  "La multiplicación escala una cantidad. La división reparte una cantidad en partes iguales. Son operaciones inversas.",
                ),
                example: "6 × 7 = 42; 42 ÷ 7 = 6",
              },
            ],
            guided: [
              bi("Calculate 8 × 6", "Calcula 8 × 6"),
              bi("Calculate 56 ÷ 8", "Calcula 56 ÷ 8"),
            ],
            handsOn: {
              language: "worksheet",
              instructions: bi(
                "Complete the multiplication and division practice problems.",
                "Completa los ejercicios de práctica de multiplicación y división."
              ),
              starter: "8 × 6 = __\n56 ÷ 8 = __",
              solution: "8 × 6 = 48\n56 ÷ 8 = 7",
              checks: [
                {
                  id: "math-m2-a",
                  label: bi("You can multiply two numbers", "Puedes multiplicar dos números"),
                  kind: "includes",
                  value: "product",
                },
                {
                  id: "math-m2-b",
                  label: bi("You can divide two numbers", "Puedes dividir dos números"),
                  kind: "includes",
                  value: "quotient",
                },
              ],
            },
            criteria: [
              bi("The product is calculated correctly", "El producto se calcula correctamente"),
              bi("The quotient is calculated correctly", "El cociente se calcula correctamente"),
            ],
            reflection: [
              bi("How are multiplication and division related?", "¿Cómo están relacionadas la multiplicación y la división?"),
            ],
            hints: [],
  offline: true,
          },
        ],
      },
    },
    {
      id: "math-stage-2",
      title: bi("Working with percentages", "Trabajando con porcentajes"),
      summary: bi(
        "Learn to find a part of a total and compare proportions.",
        "Aprende a encontrar una parte de un total y compara proporciones."
      ),
      project: {
        id: "math-budget-project",
        title: bi("Household budget project", "Proyecto de presupuesto familiar"),
        problem: bi(
          "You need to allocate your income using the 50/30/20 rule.",
          "Necesitas asignar tus ingresos usando la regla 50/30/20."
        ),
        objective: bi(
          "Calculate percentages of income for needs, wants, and savings.",
          "Calcula porcentajes de ingresos para necesidades, deseos y ahorro."
        ),
        deliverable: bi(
          "A budget plan with percentages for each category.",
          "Un plan de presupuesto con porcentajes para cada categoría."
        ),
        milestones: [
          {
            id: "math-m3",
            title: bi("Percentages of a total", "Porcentajes de un total"),
            minutes: 30,
            skills: ["math-percentages"],
            building: bi(
              "Find a part of a total and compare proportions.",
              "Encuentra una parte de un total y compara proporciones."
            ),
            problem: bi(
              "What is 20% of your monthly income?",
              "¿Cuál es el 20% de tus ingresos mensuales?"
            ),
            activation: [
              bi("If your income is 200, what is 10%?", "Si tu ingreso es 200, ¿cuál es el 10%?"),
              bi("If your income is 200, what is 25%?", "Si tu ingreso es 200, ¿cuál es el 25%?"),
            ],
            theory: [
              {
                heading: bi("Percentages of a total", "Porcentajes de un total"),
                body: bi(
                  "To find a percentage of a total, divide the part by the total and multiply by 100. Example: 20% of 100 = 20.",
                  "Para hallar un porcentaje de un total, divide la parte entre el total y multiplica por 100. Ejemplo: 20% de 100 = 20.",
                ),
                example: "20% of 100 = 20",
              },
            ],
            guided: [
              bi("Calculate 15% of 200", "Calcula el 15% de 200"),
              bi("Calculate 30% of 50", "Calcula el 30% de 50"),
            ],
            handsOn: {
              language: "worksheet",
              instructions: bi(
                "Complete the percentage calculation problems.",
                "Completa los problemas de cálculo de porcentajes."
              ),
              starter: "15% of 200 = __\n30% of 50 = __",
              solution: "15% of 200 = 30\n30% of 50 = 15",
              checks: [
                {
                  id: "math-m3-a",
                  label: bi("You can calculate a percentage", "Puedes calcular un porcentaje"),
                  kind: "min_words",
                  value: "5",
                },
              ],
            },
            criteria: [
              bi("The percentage is calculated correctly", "El porcentaje se calcula correctamente"),
            ],
            reflection: [
              bi("Where would you use percentages in real life?", "¿Dónde usarías porcentajes en la vida real?"),
            ],
            hints: [],
  offline: true,
          },
          {
            id: "math-m4",
            title: bi("Ratios and proportion", "Razones y proporción"),
            minutes: 30,
            skills: ["math-percentages"],
            building: bi(
              "Compare two quantities and scale a recipe or plan.",
              "Compara dos cantidades y escala una receta o un plan."
            ),
            problem: bi(
              "A recipe serves 4 people. How do you adjust it for 6 people?",
              "Una receta sirve para 4 personas. ¿Cómo la ajustas para 6 personas?"
            ),
            activation: [
              bi("If 2 cups of flour makes 8 cookies, how much for 12 cookies?", "Si 2 tazas de harina hacen 8 galletas, ¿cuánto para 12 galletas?"),
              bi("What is the ratio of 3 to 9?", "¿Cuál es la razón de 3 a 9?"),
            ],
            theory: [
              {
                heading: bi("Ratios and proportion", "Razones y proporción"),
                body: bi(
                  "A ratio compares two quantities. A proportion states that two ratios are equal. Scale by multiplying both terms by the same factor.",
                  "Una razón compara dos cantidades. Una proporción dice que dos razones son iguales. Escala multiplicando ambos términos por el mismo factor.",
                ),
                example: "2:6 = 1:3",
              },
            ],
            guided: [
              bi("Find the ratio of 4 to 12", "Encuentra la razón de 4 a 12"),
              bi("Scale a recipe: 2 cups flour for 4 people, how much for 8 people?", "Escala una receta: 2 tazas de harina para 4 personas, ¿cuánto para 8 personas?"),
            ],
            handsOn: {
              language: "worksheet",
              instructions: bi(
                "Complete the ratio and proportion practice problems.",
                "Completa los ejercicios de práctica de razones y proporción."
              ),
              starter: "Ratio of 4 to 12 = __\nScale recipe: 2 cups for 4 → __ cups for 8",
              solution: "Ratio of 4 to 12 = 1:3\n2 cups → 4 cups",
              checks: [
                {
                  id: "math-m4-a",
                  label: bi("You can find a ratio", "Puedes encontrar una razón"),
                  kind: "includes",
                  value: "ratio",
                },
              ],
            },
            criteria: [
              bi("The ratio is expressed correctly", "La razón se expresa correctamente"),
            ],
            reflection: [
              bi("How does proportion help in cooking or planning?", "¿Cómo ayuda la proporción en la cocina o planificación?"),
            ],
            hints: [],
  offline: true,
          },
        ],
      },
    },
    {
      id: "math-stage-3",
      title: bi("Algebra and equations", "Álgebra y ecuaciones"),
      summary: bi(
        "Use letters for unknown quantities and solve for them.",
        "Usa letras para cantidades desconocidas y resuélvelas."
      ),
      project: {
        id: "math-budget-project",
        title: bi("Household budget project", "Proyecto de presupuesto familiar"),
        problem: bi(
          "You need to find the unknown cost in your budget.",
          "Necesitas encontrar el costo desconocido en tu presupuesto."
        ),
        objective: bi(
          "Use a letter variable for an unknown value and solve the equation.",
          "Usa una variable de letra para un valor desconocido y resuelve la ecuación."
        ),
        deliverable: bi(
          "A solved equation with the unknown value found.",
          "Una ecuación resuelta con el valor desconocido encontrado."
        ),
        milestones: [
          {
            id: "math-m5",
            title: bi("Algebra basics", "Fundamentos de álgebra"),
            minutes: 35,
            skills: ["math-numbers"],
            building: bi(
              "Use letters for unknown quantities.",
              "Usa letras para cantidades desconocidas."
            ),
            problem: bi(
              "If x + 5 = 12, what is x?",
              "Si x + 5 = 12, ¿cuál es x?"
            ),
            activation: [
              bi("What value of x makes x + 3 = 10?", "¿Qué valor de x hace que x + 3 = 10?"),
              bi("What value of x makes 2x = 10?", "¿Qué valor de x hace que 2x = 10?"),
            ],
            theory: [
              {
                heading: bi("Algebra basics", "Fundamentos de álgebra"),
                body: bi(
                  "A variable represents an unknown value. Use inverse operations to solve equations. Example: x + 5 = 12, so x = 12 - 5 = 7.",
                  "Una variable representa un valor desconocido. Usa operaciones inversas para resolver ecuaciones. Ejemplo: x + 5 = 12, entonces x = 12 - 5 = 7.",
                ),
                example: "x + 5 = 12 → x = 7",
              },
            ],
            guided: [
              bi("Solve: x + 7 = 15", "Resuelve: x + 7 = 15"),
              bi("Solve: 3x = 21", "Resuelve: 3x = 21"),
            ],
            handsOn: {
              language: "worksheet",
              instructions: bi(
                "Solve the algebra problems showing your steps.",
                "Resuelve los problemas de álgebra mostrando tus pasos."
              ),
              starter: "x + 7 = 15, so x = __\n3x = 21, so x = __",
              solution: "x + 7 = 15, so x = 8\n3x = 21, so x = 7",
              checks: [
                {
                  id: "math-m5-a",
                  label: bi("You can solve a one-step equation", "Puedes resolver una ecuación de un paso"),
                  kind: "includes",
                  value: "solve",
                },
              ],
            },
            criteria: [
              bi("The value of x is found correctly", "El valor de x se encuentra correctamente"),
            ],
            reflection: [
              bi("Why do we use letters in algebra?", "¿Por qué usamos letras en álgebra?"),
            ],
            hints: [],
  offline: true,
          },
          {
            id: "math-m6",
            title: bi("Equations and real-world problems", "Ecuaciones y problemas del mundo real"),
            minutes: 40,
            skills: ["math-numbers"],
            building: bi(
              "Solve for an unknown using inverse operations.",
              "Resuelve una incógnita con operaciones inversas."
            ),
            problem: bi(
              "Your monthly budget has a unknown expense. If total income is 300 and known expenses are 180, what is the unknown expense?",
              "Tu presupuesto mensual tiene un gasto desconocido. Si el ingreso total es 300 y los gastos conocidos son 180, ¿cuál es el gasto desconocido?"
            ),
            activation: [
              bi("If income is 100 and expenses are 60, what's left?", "Si el ingreso es 100 y los gastos son 60, ¿qu sobra?"),
              bi("If you have 50 and spend some, you have 30 left. How much did you spend?", "Si tienes 50 y gastas algo, te quedan 30. ¿Cuánto gastaste?"),
            ],
            theory: [
              {
                heading: bi("Equations and real-world problems", "Ecuaciones y problemas del mundo real"),
                body: bi(
                  "Set up an equation from the problem: total = known + unknown. Solve for the unknown using inverse operations.",
                  "Plantea una ecuación a partir del problema: total = conocido + desconocido. Resuelve lo desconocido con operaciones inversas.",
                ),
                example: "300 = 180 + unknown → unknown = 120",
              },
            ],
            guided: [
              bi("Find the unknown: 200 = 120 + x", "Encuentra lo desconocido: 200 = 120 + x"),
              bi("Find the unknown: x + 45 = 100", "Encuentra lo desconocido: x + 45 = 100"),
            ],
            handsOn: {
              language: "worksheet",
              instructions: bi(
                "Solve the real-world algebra problems showing your steps.",
                "Resuelve los problemas de álgebra del mundo real mostrando tus pasos."
              ),
              starter: "200 = 120 + x, so x = __\nx + 45 = 100, so x = __",
              solution: "200 = 120 + x, so x = 80\nx + 45 = 100, so x = 55",
              checks: [
                {
                  id: "math-m6-a",
                  label: bi("You can set up and solve equations", "Puedes establecer y resolver ecuaciones"),
                  kind: "includes",
                  value: "equation",
                },
              ],
            },
            criteria: [
              bi("The unknown value is found correctly", "El valor desconocido se encuentra correctamente"),
            ],
            reflection: [
              bi("How does algebra help with budgeting?", "¿Cómo ayuda el álgebra con el presupuesto?"),
            ],
            hints: [],
  offline: true,
          },
        ],
      },
    },
  ],
};