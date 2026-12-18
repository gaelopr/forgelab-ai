import type {
  Activity,
  CalculationActivity,
  ChoiceActivity,
  CodeActivity,
  DataActivity,
  FillBlanksActivity,
  MatchingActivity,
  OrderingActivity,
  ProjectActivity,
  ReflectionActivity,
  ScenarioActivity,
  ShortAnswerActivity,
  WritingActivity,
} from "./types";
import type { Localized } from "@/lib/i18n";

const bi = (en: string, es: string): Localized => ({ en, es });

const mc = (
  id: string,
  prompt: [string, string],
  explanation: [string, string],
  options: [string, string][],
  answer: number,
): ChoiceActivity => ({
  id,
  type: "multiple_choice",
  prompt: bi(...prompt),
  explanation: bi(...explanation),
  options: options.map((label) => bi(...label)),
  answer,
});

const short = (
  id: string,
  prompt: [string, string],
  explanation: [string, string],
  accepted: string[],
): ShortAnswerActivity => ({
  id,
  type: "short_answer",
  prompt: bi(...prompt),
  explanation: bi(...explanation),
  accepted,
});

const calc = (
  id: string,
  prompt: [string, string],
  explanation: [string, string],
  answer: number,
  tolerance = 0,
): CalculationActivity => ({
  id,
  type: "calculation",
  prompt: bi(...prompt),
  explanation: bi(...explanation),
  answer,
  tolerance,
});

const order = (
  id: string,
  prompt: [string, string],
  explanation: [string, string],
  items: [string, string][],
  correctOrder: number[],
): OrderingActivity => ({
  id,
  type: "ordering",
  prompt: bi(...prompt),
  explanation: bi(...explanation),
  items: items.map((item) => bi(...item)),
  correctOrder,
});

const match = (
  id: string,
  prompt: [string, string],
  explanation: [string, string],
  pairs: [[string, string], [string, string]][],
): MatchingActivity => ({
  id,
  type: "matching",
  prompt: bi(...prompt),
  explanation: bi(...explanation),
  pairs: pairs.map(([left, right]) => ({ left: bi(...left), right: bi(...right) })),
});

const blanks = (
  id: string,
  prompt: [string, string],
  explanation: [string, string],
  template: string,
  answers: string[],
): FillBlanksActivity => ({
  id,
  type: "fill_blanks",
  prompt: bi(...prompt),
  explanation: bi(...explanation),
  template,
  blanks: answers,
});

const writing = (
  id: string,
  prompt: [string, string],
  explanation: [string, string],
  minWords: number,
  criteria: [string, string][],
): WritingActivity => ({
  id,
  type: "writing_submission",
  prompt: bi(...prompt),
  explanation: bi(...explanation),
  minWords,
  criteria: criteria.map((item) => bi(...item)),
});

const code = (
  id: string,
  prompt: [string, string],
  explanation: [string, string],
  language: CodeActivity["language"],
  starter: string,
  checks: CodeActivity["checks"],
): CodeActivity => ({
  id,
  type: "code_execution",
  prompt: bi(...prompt),
  explanation: bi(...explanation),
  language,
  starter,
  checks,
});

const data = (
  id: string,
  prompt: [string, string],
  explanation: [string, string],
  raw: string,
  accepted: string[],
): DataActivity => ({
  id,
  type: "data_interpretation",
  prompt: bi(...prompt),
  explanation: bi(...explanation),
  data: raw,
  question: bi("What does the data show?", "¿Qué muestran los datos?"),
  accepted,
});

const scenario = (
  id: string,
  prompt: [string, string],
  explanation: [string, string],
  text: [string, string],
  options: Array<[string, string, "best" | "partial" | "risky"]>,
): ScenarioActivity => ({
  id,
  type: "scenario_decision",
  prompt: bi(...prompt),
  explanation: bi(...explanation),
  scenario: bi(...text),
  options: options.map(([en, es, quality]) => ({
    label: bi(en, es),
    feedback: bi(
      `${quality === "best" ? "This is the strongest choice." : quality === "partial" ? "This is partly useful." : "This choice carries a risk."} ${explanation[0]}`,
      `${quality === "best" ? "Es la mejor opción." : quality === "partial" ? "Esto es útil en parte." : "Esta opción tiene un riesgo."} ${explanation[1]}`,
    ),
    quality,
  })),
});

const project = (id: string, projectId: string): ProjectActivity => ({
  id,
  type: "project_submission",
  projectId,
  prompt: bi(
    "Submit your project in the workspace and check it against the rubric.",
    "Entrega tu proyecto en el espacio de trabajo y revísalo con la rúbrica.",
  ),
  explanation: bi(
    "A project is evidence of applied skill. Use your own work and explain your choices.",
    "Un proyecto es evidencia de habilidad aplicada. Usa tu propio trabajo y explica tus decisiones.",
  ),
  rubric: [bi("The deliverable solves the stated problem.", "El entregable resuelve el problema planteado.")],
});

const reflection = (
  id: string,
  prompt: [string, string],
  explanation: [string, string],
  minWords = 12,
): ReflectionActivity => ({
  id,
  type: "reflection",
  prompt: bi(...prompt),
  explanation: bi(...explanation),
  minWords,
});

/**
 * OpenlearnContentCore activity bank. Every milestone has at least one
 * validated activity. Hands-on tasks remain the main evidence; these add
 * variety in recall, application and error correction.
 */
export const ACTIVITIES: Record<string, Activity[]> = {
  "fin-m1": [
    mc("fin-m1-a1", ["Which item is an expense?", "¿Cuál elemento es un gasto?"],
      ["Rent is money that goes out, so it is an expense.", "El alquiler es dinero que sale, así que es un gasto."],
      [["Salary", "Salario"], ["Rent", "Alquiler"], ["Gift received", "Regalo recibido"], ["Savings interest", "Interés de ahorro"]], 1),
    calc("fin-m1-a2", ["Income is 200 and expenses are 130. How much is left for savings?", "El ingreso es 200 y los gastos son 130. ¿Cuánto queda para ahorro?"],
      ["200 - 130 = 70.", "200 - 130 = 70."], 70),
    reflection("fin-m1-a3", ["Which cost could you change first, and why?", "¿Qué gasto podrías cambiar primero y por qué?"],
      ["Name one real cost and explain the effect of changing it.", "Nombra un gasto real y explica el efecto de cambiarlo."]),
  ],
  "fin-m2": [
    calc("fin-m2-a1", ["You save 15% of a 300 income. How much do you save?", "Ahorras el 15% de un ingreso de 300. ¿Cuánto ahorras?"],
      ["300 x 0.15 = 45.", "300 x 0.15 = 45."], 45),
    scenario("fin-m2-a2", ["Your phone breaks and you need 60. What is the safest first step?", "Tu teléfono se rompe y necesitas 60. ¿Cuál es el primer paso más seguro?"],
      ["A small buffer and a clear target help without borrowing at high cost.", "Un fondo pequeño y una meta clara ayudan sin pedir prestado a alto costo."],
      ["You have 10 set aside and can save 10 a week.", "Tienes 10 guardados y puedes ahorrar 10 por semana."],
      [
        ["Save 10 a week and ask about a low-cost repair option first", "Ahorrar 10 por semana y preguntar primero por una reparación económica", "best"],
        ["Borrow the full 60 today from the first lender you find", "Prestar los 60 hoy con el primer prestamista que encuentres", "risky"],
        ["Ignore the repair and spend your savings on something else", "Ignorar la reparación y gastar tus ahorros en otra cosa", "risky"],
        ["Wait one week, save 10 and compare two repair prices", "Esperar una semana, ahorrar 10 y comparar dos precios de reparación", "partial"],
      ]),
    blanks("fin-m2-a3", ["Complete the percentage plan: needs 50%, wants 30%, savings ___%.", "Completa el plan: necesidades 50%, gustos 30%, ahorro ___%."],
      ["The three parts add to 100%. 100 - 50 - 30 = 20.", "Las tres partes suman 100%. 100 - 50 - 30 = 20."],
      "Needs 50% + wants 30% + savings [___]% = 100%", ["20", "20%"]),
  ],
  "eng-m1": [
    order("eng-m1-a1", ["Put the parts of a short work email in order.", "Ordena las partes de un correo de trabajo corto."],
      ["A reader expects subject, greeting, reason, question, closing.", "Quien lee espera asunto, saludo, motivo, pregunta y cierre."],
      [["Subject: Question about the job", "Subject: Question about the job"], ["Dear Ms. Lopez,", "Dear Ms. Lopez,"], ["I am writing about the shop assistant job.", "I am writing about the shop assistant job."], ["Is the morning shift still open?", "Is the morning shift still open?"], ["Thank you, Luis", "Thank you, Luis"]],
      [0, 1, 2, 3, 4]),
    blanks("eng-m1-a2", ["Complete the email sentence: “I am writing ___ the job.”", "Completa la oración: “I am writing ___ the job.”"],
      ["Use “about” to name the topic of your email.", "Usa “about” para nombrar el tema de tu correo."],
      "I am writing [___] the job.", ["about"]),
    short("eng-m1-a3", ["Write one clear question to ask if a job is still open.", "Escribe una pregunta clara para preguntar si un trabajo sigue disponible."],
      ["A clear question can start with “Is the … still open?”", "Una pregunta clara puede empezar con “Is the … still open?”"],
      ["is the job still open", "is the position still open", "is this job still open", "is the job available", "is the shift still open"]),
  ],
  "eng-m2": [
    mc("eng-m2-a1", ["Which sentence says what you can do?", "¿Qué oración dice lo que puedes hacer?"],
      ["“I can help customers” names a real skill.", "“I can help customers” nombra una habilidad real."],
      [["I live in a small town.", "I live in a small town."], ["I can help customers.", "I can help customers."], ["My name is Sam.", "My name is Sam."], ["I am 20 years old.", "I am 20 years old."]], 1),
    writing("eng-m2-a2", ["Write three short sentences about your name, one skill and your work goal.", "Escribe tres oraciones cortas sobre tu nombre, una habilidad y tu meta de trabajo."],
      ["Aim for one idea in each sentence. Show one example of your skill.", "Busca una idea por oración. Muestra un ejemplo de tu habilidad."], 18,
      [["Three sentences or a clear short text", "Tres oraciones o un texto corto claro"], ["Names one skill with an example", "Nombra una habilidad con un ejemplo"], ["States a work goal", "Indica una meta de trabajo"]]),
    reflection("eng-m2-a3", ["Why is a short introduction easier to understand?", "¿Por qué es más fácil entender una presentación corta?"],
      ["Think about the reader's time and the number of ideas per sentence.", "Piensa en el tiempo de quien lee y en las ideas por oración."]),
  ],
  "py-m1": [
    calc("py-m1-a1", ["Lunch costs 2.50 for each of 5 days. What is the weekly cost?", "El almuerzo cuesta 2.50 por 5 días. ¿Cuál es el costo semanal?"],
      ["2.50 x 5 = 12.50.", "2.50 x 5 = 12.50."], 12.5, 0.01),
    mc("py-m1-a2", ["Why does 0.1 + 0.2 print 0.30000000000000004?", "¿Por qué 0.1 + 0.2 imprime 0.30000000000000004?"],
      ["Some decimals cannot be stored exactly in binary floating point.", "Algunos decimales no se pueden guardar exactamente en punto flotante binario."],
      [["Python adds an extra digit on purpose", "Python agrega un dígito extra a propósito"], ["Binary cannot represent every decimal exactly", "El binario no puede representar todo decimal con exactitud"], ["The print function is broken", "La función print está dañada"], ["The value is text, not a number", "El valor es texto, no un número"]], 1),
    short("py-m1-a3", ["Which Python function rounds a number to two decimals?", "¿Qué función de Python redondea un número a dos decimales?"],
      ["Use the function name only.", "Usa solo el nombre de la función."], ["round", "round()"]),
  ],
  "py-m2": [
    mc("py-m2-a1", ["What should is_valid_amount(-5) return?", "¿Qué debe devolver is_valid_amount(-5)?"],
      ["An expense amount must be positive, so -5 is invalid.", "Un monto de gasto debe ser positivo, así que -5 no es válido."],
      [["True", "True"], ["False", "False"], ["-5", "-5"], ["An error", "Un error"]], 1),
    order("py-m2-a2", ["Put the function pieces in working order.", "Ordena las partes de la función para que funcione."],
      ["A function starts with def, checks a condition and returns the list.", "Una función empieza con def, revisa una condición y devuelve la lista."],
      [["def add_expense(expenses, name, amount):", "def add_expense(expenses, name, amount):"], ["if is_valid_amount(amount):", "if is_valid_amount(amount):"], ["expenses.append({\"name\": name, \"amount\": amount})", "expenses.append({\"name\": name, \"amount\": amount})"], ["return expenses", "return expenses"]],
      [0, 1, 2, 3]),
    short("py-m2-a3", ["What keyword sends a value out of a function?", "¿Qué palabra clave envía un valor fuera de una función?"],
      ["One word.", "Una palabra."], ["return"]),
  ],
  "py-m3": [
    blanks("py-m3-a1", ["Complete the safe accumulator: totals[category] = totals.___(category, 0) + amount", "Completa el acumulador seguro: totals[category] = totals.___(category, 0) + amount"],
      [".get() returns the default 0 when the key is new.", ".get() devuelve el 0 por defecto cuando la clave es nueva."],
      "totals[category] = totals.[___](category, 0) + amount", ["get", ".get"]),
    match("py-m3-a2", ["Match each structure with its job.", "Relaciona cada estructura con su función."],
      ["Lists keep order; dictionaries map keys to values.", "Las listas guardan orden; los diccionarios relacionan claves con valores."],
      [[["List", "Lista"], ["Ordered items by position", "Elementos ordenados por posición"]], [["Dictionary", "Diccionario"], ["Values reached by a key", "Valores accedidos por una clave"]]]),
  ],
  "py-m4": [
    order("py-m4-a1", ["Order the safe file-loading steps.", "Ordena los pasos seguros para cargar un archivo."],
      ["Try the open, load the JSON, and catch a missing or damaged file.", "Intenta abrir, carga el JSON y captura un archivo faltante o dañado."],
      [["try:", "try:"], ["with open(path) as f:", "with open(path) as f:"], ["return json.load(f)", "return json.load(f)"], ["except (FileNotFoundError, json.JSONDecodeError):", "except (FileNotFoundError, json.JSONDecodeError):"], ["return []", "return []"]],
      [0, 1, 2, 3, 4]),
    data("py-m4-a2", ["The file contains [{“amount”: 2.5}, {“amount”: 1.0}]. How many expenses load?", "El archivo contiene [{“amount”: 2.5}, {“amount”: 1.0}]. ¿Cuántos gastos se cargan?"],
      ["A JSON array with two objects loads as a list with two items.", "Un arreglo JSON con dos objetos se carga como una lista de dos elementos."],
      "[\n  {\"name\": \"Lunch\", \"amount\": 2.5},\n  {\"name\": \"Bus\", \"amount\": 1.0}\n]", ["2", "two", "dos"]),
  ],
  "web-m1": [
    match("web-m1-a1", ["Match each element with its role.", "Relaciona cada elemento con su rol."],
      ["Semantic elements describe their purpose.", "Los elementos semánticos describen su propósito."],
      [[["header", "header"], ["Introductory content", "Contenido introductorio"]], [["label", "label"], ["Names a form input", "Nombra un campo de formulario"]], [["aria-live", "aria-live"], ["Announces changes", "Anuncia cambios"]]]),
    order("web-m1-a2", ["Order the HTML parts of an accessible form.", "Ordena las partes HTML de un formulario accesible."],
      ["A form starts with a form element, then a label, input and button.", "Un formulario empieza con form, luego label, input y button."],
      [["<form>", "<form>"], ["<label for=\"task\">New task</label>", "<label for=\"task\">New task</label>"], ["<input id=\"task\" name=\"task\">", "<input id=\"task\" name=\"task\">"], ["<button type=\"submit\">Add</button>", "<button type=\"submit\">Add</button>"], ["</form>", "</form>"]],
      [0, 1, 2, 3, 4]),
  ],
  "web-m2": [
    mc("web-m2-a1", ["What is a good minimum tap target size?", "¿Cuál es un buen tamaño mínimo para un área táctil?"],
      ["44px gives fingers enough room to tap reliably.", "44px da suficiente espacio a los dedos para tocar con precisión."],
      [["10px", "10px"], ["24px", "24px"], ["44px", "44px"], ["100px always", "100px siempre"]], 2),
    blanks("web-m2-a2", ["Complete the responsive CSS rule: @media (max-width: 600px) { .row { display: ___; } }", "Completa la regla CSS adaptable: @media (max-width: 600px) { .row { display: ___; } }"],
      ["flex with flex-wrap lets items move onto a new line on small screens.", "flex con flex-wrap permite que los elementos pasen a otra línea en pantallas pequeñas."],
      "@media (max-width: 600px) { .row { display: [___]; flex-wrap: wrap; } }", ["flex"]),
  ],
  "web-m3": [
    short("web-m3-a1", ["Which array method adds a new task to the end?", "¿Qué método de arreglo agrega una tarea nueva al final?"],
      ["Include the parentheses.", "Incluye los paréntesis."], ["push", "push()", ".push()"]),
    order("web-m3-a2", ["Order the steps to show a new task on the page.", "Ordena los pasos para mostrar una tarea nueva en la página."],
      ["Add the task to the array, create a list item, set its text and append it.", "Agrega la tarea al arreglo, crea un elemento de lista, pon su texto y añádelo."],
      [["tasks.push(text)", "tasks.push(text)"], ["const li = document.createElement(\"li\")", "const li = document.createElement(\"li\")"], ["li.textContent = text", "li.textContent = text"], ["list.appendChild(li)", "list.appendChild(li)"]],
      [0, 1, 2, 3]),
  ],
  "web-m4": [
    mc("web-m4-a1", ["Why parse stored data inside try / catch?", "¿Por qué interpretar datos guardados dentro de try / catch?"],
      ["Stored text can be damaged or written by an older version.", "El texto guardado puede estar dañado o escrito por una versión anterior."],
      [["JSON.parse never fails", "JSON.parse nunca falla"], ["Damaged JSON throws an error and catch can recover", "El JSON dañado lanza un error y catch puede recuperarse"], ["It makes storage faster", "Hace el almacenamiento más rápido"], ["It hides all tasks", "Oculta todas las tareas"]], 1),
    blanks("web-m4-a2", ["Complete the pair: localStorage.setItem(key, JSON.___(tasks)) and JSON.___(raw).", "Completa el par: localStorage.setItem(key, JSON.___(tasks)) y JSON.___(raw)."],
      ["stringify turns data into text; parse turns text back into data.", "stringify convierte datos en texto; parse convierte texto en datos."],
      "Save: JSON.[___](tasks) · Load: JSON.[___](raw)", ["stringify", "parse"]),
  ],
  "ai-m1": [
    calc("ai-m1-a1", ["What is the mean of 4, 6 and 11?", "¿Cuál es la media de 4, 6 y 11?"],
      ["(4 + 6 + 11) / 3 = 21 / 3 = 7.", "(4 + 6 + 11) / 3 = 21 / 3 = 7."], 7),
    data("ai-m1-a2", ["Data: 10, 12, 11, 13, 70. Which summary is more robust to the outlier?", "Datos: 10, 12, 11, 13, 70. ¿Qué resumen es más robusto ante el valor atípico?"],
      ["The median 12 is not pulled up by the single value 70.", "La mediana 12 no es arrastrada por el único valor 70."],
      "prices: [10, 12, 11, 13, 70]\nmean: 23.2\nmedian: 12", ["median", "mediana", "the median", "la mediana"]),
  ],
  "ai-m2": [
    scenario("ai-m2-a1", ["A price cell contains an empty string. What should you do first?", "Una celda de precio contiene una cadena vacía. ¿Qué debes hacer primero?"],
      ["An empty value cannot be used as a number. Check the source, then decide whether to convert or remove.", "Un valor vacío no se puede usar como número. Revisa la fuente y luego decide si convertir o eliminar."],
      ["A data table has one empty price and nine valid prices.", "Una tabla tiene un precio vacío y nueve precios válidos."],
      [
        ["Treat the empty value as 0 and keep it silently", "Tratar el vacío como 0 y mantenerlo en silencio", "risky"],
        ["Check the row, then convert valid values and remove or flag the empty one", "Revisar la fila, convertir los valores válidos y eliminar o marcar el vacío", "best"],
        ["Delete the whole data set", "Eliminar todo el conjunto de datos", "risky"],
        ["Replace the empty value with the largest price", "Reemplazar el vacío con el precio más alto", "risky"],
      ]),
    data("ai-m2-a2", ["Rows: price “12”, “error”, “18”, “”. How many valid numeric prices remain?", "Filas: precio “12”, “error”, “18”, “”. ¿Cuántos precios numéricos válidos quedan?"],
      ["Only “12” and “18” convert to finite numbers.", "Solo “12” y “18” se convierten en números finitos."],
      "rows: [\"12\", \"error\", \"18\", \"\"]", ["2", "two", "dos"]),
  ],
  "ai-m3": [
    calc("ai-m3-a1", ["A line goes through (0, 2) and (3, 8). What is the slope?", "Una recta pasa por (0, 2) y (3, 8). ¿Cuál es la pendiente?"],
      ["Slope = (8 - 2) / (3 - 0) = 6 / 3 = 2.", "Pendiente = (8 - 2) / (3 - 0) = 6 / 3 = 2."], 2),
    short("ai-m3-a2", ["In y = 2x + 5, what is the intercept?", "En y = 2x + 5, ¿cuál es la intersección?"],
      ["The intercept is the value of y when x is 0.", "La intersección es el valor de y cuando x es 0."], ["5"]),
  ],
  "ai-m4": [
    calc("ai-m4-a1", ["A prediction is 15 and the real value is 11. What is the error (prediction minus real)?", "Una predicción es 15 y el valor real es 11. ¿Cuál es el error (predicción menos real)?"],
      ["15 - 11 = 4.", "15 - 11 = 4."], 4),
    scenario("ai-m4-a2", ["Your model has low error on the training data but large error on new houses. What is the best response?", "Tu modelo tiene poco error en los datos de entrenamiento pero mucho error en casas nuevas. ¿Cuál es la mejor respuesta?"],
      ["This pattern suggests overfitting. Measure on held-out data and simplify the model.", "Este patrón sugiere sobreajuste. Mide en datos reservados y simplifica el modelo."],
      ["Training RMSE is 1.2; test RMSE is 9.8.", "El RMSE de entrenamiento es 1.2; el de prueba es 9.8."],
      [
        ["Report only the training score", "Reportar solo el resultado de entrenamiento", "risky"],
        ["Evaluate on held-out data and simplify the model", "Evaluar con datos reservados y simplificar el modelo", "best"],
        ["Add every feature you can find", "Agregar todas las variables posibles", "risky"],
        ["Delete the test set", "Eliminar el conjunto de prueba", "risky"],
      ]),
  ],
  "money-monthly-budget": [project("fin-project-a1", "money-monthly-budget")],
  "english-work-pack": [project("eng-project-a1", "english-work-pack")],
  "py-expense-tracker": [
    project("py-project-a1", "py-expense-tracker"),
    code("py-project-a2", ["Write a one-line function that doubles an amount.", "Escribe una función de una línea que duplique un monto."],
      ["def double(amount): return amount * 2", "def double(amount): return amount * 2"],
      "python",
      "def double(amount):\n    # return the doubled amount\n    pass",
      [
        { id: "c1", label: bi("You used return", "Usaste return"), kind: "includes", value: "return" },
        { id: "c2", label: bi("You multiplied by 2", "Multiplicaste por 2"), kind: "includes", value: "2" },
      ]),
  ],
  "web-focus-board": [project("web-project-a1", "web-focus-board")],
  "ai-house-prices": [project("ai-project-a1", "ai-house-prices")],
};

export function getActivities(milestoneId: string): Activity[] {
  const specific = ACTIVITIES[milestoneId];
  if (specific?.length) return specific;
  const projectActivity = Object.entries(ACTIVITIES).find(([key]) => key.endsWith("-project-a1") && false);
  void projectActivity;
  const direct = Object.values(ACTIVITIES).flat().find((item) => item.type === "project_submission" && item.projectId === milestoneId);
  if (direct) return [direct];
  return [];
}

/** Project submission prompts are also reachable from the project workspace. */
export function getActivitiesForProject(projectId: string): Activity[] {
  return Object.values(ACTIVITIES)
    .flat()
    .filter((item) => item.type === "project_submission" && item.projectId === projectId);
}
