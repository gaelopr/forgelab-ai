import type { Localized } from "@/lib/i18n";

export interface DiagnosticOption {
  label: Localized;
  misconception?: Localized;
}

export interface DiagnosticQuestion {
  id: string;
  pathId: string;
  conceptId?: string;
  difficulty: 1 | 2 | 3;
  prompt: Localized;
  options: DiagnosticOption[];
  answer: number;
  explanation: Localized;
}

const bi = (en: string, es: string): Localized => ({ en, es });

function q(
  id: string,
  pathId: string,
  difficulty: 1 | 2 | 3,
  prompt: [string, string],
  options: [string, string][],
  answer: number,
  explanation: [string, string],
  conceptId?: string,
  misconceptions?: Record<number, [string, string]>,
): DiagnosticQuestion {
  return {
    id,
    pathId,
    difficulty,
    conceptId,
    prompt: bi(...prompt),
    options: options.map((label, index) => ({
      label: bi(...label),
      misconception: misconceptions?.[index] ? bi(...misconceptions[index]) : undefined,
    })),
    answer,
    explanation: bi(...explanation),
  };
}

/**
 * Optional, low-pressure diagnostic. It estimates a starting level and finds
 * common misconceptions. It never marks a learner as advanced without later
 * evidence in their actual work.
 */
export const DIAGNOSTIC_QUESTIONS: DiagnosticQuestion[] = [
  // Money and maths
  q("fin-d1", "money-basics", 1, ["You earn 200 and spend 130. How much is left?", "Ganas 200 y gastas 130. ¿Cuánto queda?"],
    [["20", "20"], ["70", "70"], ["330", "330"], ["I am not sure", "No estoy seguro"]], 1,
    ["Income minus expenses is 200 - 130 = 70.", "Ingresos menos gastos es 200 - 130 = 70."], "math-add-subtract",
    { 0: ["Subtracting the wrong digits often happens. Line up the tens and ones.", "Restar los dígitos equivocados es común. Alinea decenas y unidades."], 2: ["Adding instead of subtracting gives 330.", "Sumar en lugar de restar da 330."] }),
  q("fin-d2", "money-basics", 1, ["Which pair is income and expense?", "¿Cuál pareja es ingreso y gasto?"],
    [["Salary and rent", "Salario y alquiler"], ["Rent and savings", "Alquiler y ahorro"], ["Salary and savings", "Salario y ahorro"], ["Rent and food", "Alquiler y comida"]], 0,
    ["Income comes in (salary). An expense goes out (rent).", "El ingreso entra (salario). El gasto sale (alquiler)."], "fin-income-expenses",
    { 3: ["Both of these go out. Look for the one that comes in.", "Ambos salen. Busca el que entra."] }),
  q("fin-d3", "money-basics", 2, ["What is 10% of 80?", "¿Cuánto es el 10% de 80?"],
    [["8", "8"], ["10", "10"], ["18", "18"], ["80", "80"]], 0,
    ["10% means 10 out of 100, or one tenth. 80 / 10 = 8.", "10% significa 10 de cada 100, o una décima parte. 80 / 10 = 8."], "math-percentages",
    { 1: ["10 is the percentage, not the result.", "10 es el porcentaje, no el resultado."], 2: ["18 adds 10 to 8. Percent means multiply by 0.10.", "18 suma 10 a 8. Por ciento significa multiplicar por 0.10."] }),
  q("fin-d4", "money-basics", 2, ["A 200 income uses 50% for needs. How much is that?", "Un ingreso de 200 usa 50% para necesidades. ¿Cuánto es?"],
    [["50", "50"], ["100", "100"], ["150", "150"], ["200", "200"]], 1,
    ["50% is half. Half of 200 is 100.", "50% es la mitad. La mitad de 200 es 100."], "fin-percent-planning",
    { 0: ["50 is the percent, not the amount.", "50 es el porcentaje, no el monto."], 2: ["150 would be 75%.", "150 sería 75%."] }),
  q("fin-d5", "money-basics", 3, ["You save 15% of 300 each month. How much per month?", "Ahorras 15% de 300 cada mes. ¿Cuánto por mes?"],
    [["15", "15"], ["30", "30"], ["45", "45"], ["60", "60"]], 2,
    ["300 x 0.15 = 45. 10% is 30 and 5% is 15; together 45.", "300 x 0.15 = 45. 10% es 30 y 5% es 15; juntos 45."], "math-percentages",
    { 1: ["30 is only 10%. Add another 5% (15).", "30 es solo el 10%. Suma otro 5% (15)."], 3: ["60 would be 20%.", "60 sería 20%."] }),

  // English
  q("eng-d1", "english-for-work", 1, ["Which word means the reason you write?", "¿Qué palabra significa el motivo por el que escribes?"],
    [["Subject", "Asunto"], ["Closing", "Cierre"], ["Because", "Porque"], ["Name", "Nombre"]], 2,
    ["A reason often starts with because or explains why you write.", "Un motivo suele empezar con because o explica por qué escribes."], "eng-email-parts"),
  q("eng-d2", "english-for-work", 1, ["Choose the clearest greeting for a job email.", "Elige el saludo más claro para un correo de trabajo."],
    [["Hey!", "Hey!"], ["Dear Ms. Lopez,", "Dear Ms. Lopez,"], ["What up", "What up"], ["To nobody", "A nadie"]], 1,
    ["“Dear” plus the person's name is polite and clear.", "“Dear” más el nombre de la persona es claro y cortés."], "eng-email-parts"),
  q("eng-d3", "english-for-work", 2, ["Which sentence asks a clear question?", "¿Qué oración hace una pregunta clara?"],
    [["I am writing about the job.", "I am writing about the job."], ["Is the morning shift still open?", "Is the morning shift still open?"], ["The job morning shift.", "The job morning shift."], ["Thank you.", "Thank you."]], 1,
    ["A question needs a helping verb (Is) and a question mark.", "Una pregunta necesita un verbo auxiliar (Is) y signo de interrogación."], "eng-question-forms"),
  q("eng-d4", "english-for-work", 2, ["Which introduction states a skill?", "¿Qué presentación menciona una habilidad?"],
    [["My name is Ana.", "My name is Ana."], ["I live in a small town.", "I live in a small town."], ["I can repair bicycles.", "I can repair bicycles."], ["I want a job.", "I want a job."]], 2,
    ["“I can repair bicycles” describes something you can do.", "“I can repair bicycles” describe algo que puedes hacer."], "eng-work-intro"),
  q("eng-d5", "english-for-work", 3, ["You want to know if a job is open. Which subject is best?", "Quieres saber si un trabajo está disponible. ¿Qué asunto es mejor?"],
    [["Hello", "Hello"], ["Question about the shop assistant job", "Question about the shop assistant job"], ["My email", "My email"], ["Urgent!!!", "Urgent!!!"]], 1,
    ["A good subject names the job and the purpose in a few words.", "Un buen asunto nombra el trabajo y el propósito en pocas palabras."], "eng-email-parts"),

  // Programming
  q("py-d1", "python-expense-tracker", 1, ["What does amount = 2.50 do in Python?", "¿Qué hace amount = 2.50 en Python?"],
    [["Prints 2.50", "Imprime 2.50"], ["Stores 2.50 under the name amount", "Guarda 2.50 bajo el nombre amount"], ["Adds 2.50 to amount", "Suma 2.50 a amount"], ["Asks the user for a number", "Pide un número al usuario"]], 1,
    ["The equals sign stores the value on the right in the name on the left.", "El signo igual guarda el valor de la derecha en el nombre de la izquierda."], "prog-variables"),
  q("py-d2", "python-expense-tracker", 1, ["Which value is a whole number (int)?", "¿Qué valor es un número entero (int)?"],
    [["2.50", "2.50"], ["\"2.50\"", "\"2.50\""], ["5", "5"], ["True", "True"]], 2,
    ["5 has no decimal point or quotes, so it is an int.", "5 no tiene punto decimal ni comillas, así que es un int."], "prog-data-types",
    { 0: ["2.50 is a float because it has a decimal point.", "2.50 es un float porque tiene punto decimal."], 1: ["Quotes make it a string.", "Las comillas lo convierten en cadena."] }),
  q("py-d3", "python-expense-tracker", 2, ["What does a function's return do?", "¿Qué hace el return de una función?"],
    [["Prints a value on screen", "Imprime un valor en pantalla"], ["Sends a value back to the caller", "Devuelve un valor a quien la llama"], ["Stops the whole program", "Detiene todo el programa"], ["Creates a new file", "Crea un archivo nuevo"]], 1,
    ["return gives a value back so the caller can store or reuse it.", "return devuelve un valor para que quien llama pueda guardarlo o reutilizarlo."], "prog-functions",
    { 0: ["print shows text; return sends a value back.", "print muestra texto; return devuelve un valor."] }),
  q("py-d4", "python-expense-tracker", 2, ["What is totals.get(\"food\", 0) when \"food\" is missing?", "¿Qué es totals.get(\"food\", 0) cuando falta \"food\"?"],
    [["It crashes with KeyError", "Falla con KeyError"], ["It returns 0", "Devuelve 0"], ["It deletes food", "Borra food"], ["It returns None", "Devuelve None"]], 1,
    ["The second argument to .get() is the default value.", "El segundo argumento de .get() es el valor por defecto."], "prog-dicts",
    { 0: ["Square brackets crash on a missing key. .get() is safe.", "Los corchetes fallan con una clave ausente. .get() es seguro."] }),
  q("py-d5", "python-expense-tracker", 3, ["Why wrap file loading in try / except?", "¿Por qué envolver la carga de archivos en try / except?"],
    [["To make the file smaller", "Para hacer el archivo más pequeño"], ["To handle a missing or damaged file without crashing", "Para manejar un archivo faltante o dañado sin fallar"], ["To print faster", "Para imprimir más rápido"], ["To skip saving data", "Para evitar guardar datos"]], 1,
    ["try / except lets the program choose a safe response when a specific error occurs.", "try / except permite elegir una respuesta segura cuando ocurre un error específico."], "prog-errors"),

  // Web
  q("web-d1", "web-productivity-app", 1, ["Which element is best for the main title of a page?", "¿Qué elemento es mejor para el título principal de una página?"],
    [["<div>", "<div>"], ["<h1>", "<h1>"], ["<span>", "<span>"], ["<p>", "<p>"]], 1,
    ["h1 marks the main heading so people and screen readers can find it.", "h1 marca el título principal para que personas y lectores de pantalla lo encuentren."], "web-semantics"),
  q("web-d2", "web-productivity-app", 1, ["How do you connect a label to an input?", "¿Cómo conectas una etiqueta con una entrada?"],
    [["Same color", "Mismo color"], ["label for matches input id", "for de label coincide con id de input"], ["Place them in one div", "Ponerlos en un div"], ["Use a placeholder only", "Usar solo un placeholder"]], 1,
    ["The label's for attribute must match the input's id.", "El atributo for de la etiqueta debe coincidir con el id de la entrada."], "web-labels"),
  q("web-d3", "web-productivity-app", 2, ["What does a media query do in CSS?", "¿Qué hace una media query en CSS?"],
    [["Loads JavaScript", "Carga JavaScript"], ["Applies styles for conditions such as screen width", "Aplica estilos según condiciones como el ancho de pantalla"], ["Saves data locally", "Guarda datos localmente"], ["Creates a form", "Crea un formulario"]], 1,
    ["A media query applies rules only when a condition matches, such as max-width: 600px.", "Una media query aplica reglas solo cuando coincide una condición, como max-width: 600px."], "web-responsive"),
  q("web-d4", "web-productivity-app", 2, ["Which method adds an item to the end of an array?", "¿Qué método agrega un elemento al final de un arreglo?"],
    [["push()", "push()"], ["pop()", "pop()"], ["slice()", "slice()"], ["find()", "find()"]], 0,
    ["push() adds to the end and returns the new length.", "push() agrega al final y devuelve la nueva longitud."], "web-dom"),
  q("web-d5", "web-productivity-app", 3, ["Why use JSON.stringify before localStorage.setItem?", "¿Por qué usar JSON.stringify antes de localStorage.setItem?"],
    [["localStorage only stores strings", "localStorage solo guarda cadenas"], ["It makes text shorter", "Hace el texto más corto"], ["It runs the code", "Ejecuta el código"], ["It creates a cookie", "Crea una cookie"]], 0,
    ["localStorage stores strings. JSON.stringify turns an array or object into a string you can parse later.", "localStorage guarda cadenas. JSON.stringify convierte un arreglo u objeto en una cadena que puedes interpretar después."], "web-storage"),

  // AI and data
  q("ai-d1", "ai-data-analyzer", 1, ["What does the mean of 2, 4 and 6 equal?", "¿Cuánto es la media de 2, 4 y 6?"],
    [["2", "2"], ["4", "4"], ["6", "6"], ["12", "12"]], 1,
    ["Add the values (12) and divide by how many (3): 4.", "Suma los valores (12) y divide entre cuántos hay (3): 4."], "ai-summary-stats"),
  q("ai-d2", "ai-data-analyzer", 1, ["Why clean data before analysis?", "¿Por qué limpiar los datos antes de analizar?"],
    [["Wrong or empty values can change the result", "Valores incorrectos o vacíos pueden cambiar el resultado"], ["It makes charts colorful", "Hace las gráficas coloridas"], ["It removes every row", "Elimina todas las filas"], ["It predicts the future", "Predice el futuro"]], 0,
    ["Bad rows distort averages and models, so check or remove them first.", "Las filas malas distorsionan promedios y modelos, así que revísalas o elimínalas primero."], "ai-cleaning"),
  q("ai-d3", "ai-data-analyzer", 2, ["In y = slope * x + intercept, what changes when x rises by 1?", "En y = pendiente * x + intersección, ¿qué cambia cuando x sube 1?"],
    [["y changes by the intercept", "y cambia según la intersección"], ["y changes by the slope", "y cambia según la pendiente"], ["y stays the same", "y no cambia"], ["x becomes zero", "x se vuelve cero"]], 1,
    ["The slope is the change in y for each one-unit change in x.", "La pendiente es el cambio en y por cada unidad que cambia x."], "ai-regression"),
  q("ai-d4", "ai-data-analyzer", 2, ["A model's prediction is 12 and the real value is 10. What is the error?", "La predicción de un modelo es 12 y el valor real es 10. ¿Cuál es el error?"],
    [["2", "2"], ["-2", "-2"], ["12", "12"], ["120", "120"]], 0,
    ["Prediction minus real value is 12 - 10 = 2.", "Predicción menos valor real es 12 - 10 = 2."], "ai-evaluation"),
  q("ai-d5", "ai-data-analyzer", 3, ["Two models have RMSE 1.5 and RMSE 4.0. Which one is usually closer to the data?", "Dos modelos tienen RMSE 1.5 y RMSE 4.0. ¿Cuál suele estar más cerca de los datos?"],
    [["RMSE 1.5", "RMSE 1.5"], ["RMSE 4.0", "RMSE 4.0"], ["They are equal", "Son iguales"], ["RMSE does not measure error", "RMSE no mide el error"]], 0,
    ["A lower RMSE means smaller typical prediction errors on the same data.", "Un RMSE más bajo significa errores típicos de predicción más pequeños en los mismos datos."], "ai-evaluation"),
];

export function diagnosticForPath(pathId: string): DiagnosticQuestion[] {
  return DIAGNOSTIC_QUESTIONS.filter((item) => item.pathId === pathId);
}

export function pickAdaptiveQuestion(
  pool: DiagnosticQuestion[],
  answered: string[],
  targetDifficulty: 1 | 2 | 3,
): DiagnosticQuestion | null {
  const remaining = pool.filter((item) => !answered.includes(item.id));
  if (!remaining.length) return null;
  return (
    remaining.find((item) => item.difficulty === targetDifficulty) ??
    remaining.sort(
      (a, b) => Math.abs(a.difficulty - targetDifficulty) - Math.abs(b.difficulty - targetDifficulty),
    )[0]
  );
}
