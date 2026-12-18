import type { LearningPath } from "./types";

const bi = (en: string, es: string) => ({ en, es });

export const aiPath: LearningPath = {
  id: "ai-data-analyzer",
  title: bi("Analyze data and predict a price", "Analiza datos y predice un precio"),
  tagline: bi(
    "Learn the maths behind machine learning by building a model from scratch, then judging it honestly.",
    "Aprende las matemáticas del aprendizaje automático creando un modelo desde cero y evaluándolo con honestidad.",
  ),
  domain: "ai",
  level: bi("Intermediate", "Intermedio"),
  hours: 18,
  skills: [
    {
      id: "ai-stats",
      label: bi("Descriptive statistics", "Estadística descriptiva"),
      why: bi(
        "You cannot model data you cannot describe. Mean and median reveal the shape of a data set.",
        "No puedes modelar datos que no puedes describir. La media y la mediana revelan la forma de un conjunto de datos.",
      ),
    },
    {
      id: "ai-cleaning",
      label: bi("Data cleaning", "Limpieza de datos"),
      why: bi(
        "Most real data is incomplete. Cleaning decides whether your result is true or noise.",
        "La mayoría de los datos reales están incompletos. La limpieza decide si tu resultado es verdadero o ruido.",
      ),
    },
    {
      id: "ai-regression",
      label: bi("Linear regression", "Regresión lineal"),
      why: bi(
        "This is the smallest complete learning algorithm. Every larger model repeats its ideas.",
        "Es el algoritmo de aprendizaje completo más pequeño. Todo modelo mayor repite sus ideas.",
      ),
    },
    {
      id: "ai-evaluation",
      label: bi("Model evaluation", "Evaluación de modelos"),
      why: bi(
        "A model you cannot measure is a guess. Evaluation is how you earn trust in a result.",
        "Un modelo que no puedes medir es una suposición. La evaluación es cómo ganas confianza en un resultado.",
      ),
    },
  ],
  stages: [
    {
      id: "ai-stage-1",
      title: bi("Stage 1 — From data to a model", "Etapa 1 — De los datos al modelo"),
      summary: bi(
        "Describe a data set, clean it, fit a line, then measure how wrong the line is.",
        "Describe un conjunto de datos, límpialo, ajusta una recta y mide cuánto se equivoca.",
      ),
      project: {
        id: "ai-house-prices",
        title: bi("The house price predictor", "El predictor de precios de vivienda"),
        problem: bi(
          "A family wants to know if an advertised house price is fair. They have 12 recent sales in the same area, with size in square metres and price.",
          "Una familia quiere saber si el precio anunciado de una casa es justo. Tienen 12 ventas recientes de la misma zona, con tamaño en metros cuadrados y precio.",
        ),
        objective: bi(
          "Build a model that predicts price from size, then report its error in the same units as the price so anyone can judge it.",
          "Crea un modelo que prediga el precio a partir del tamaño y luego informa su error en las mismas unidades del precio para que cualquiera pueda juzgarlo.",
        ),
        deliverable: bi(
          "A working predictor with a written error report and one sentence about what the model cannot see.",
          "Un predictor que funciona con un informe escrito del error y una frase sobre lo que el modelo no puede ver.",
        ),
        milestones: [
          {
            id: "ai-m1",
            title: bi("Describe the data", "Describe los datos"),
            minutes: 40,
            skills: ["ai-stats"],
            building: bi(
              "The first analysis: the average price and the typical price of the 12 sales.",
              "El primer análisis: el precio promedio y el precio típico de las 12 ventas.",
            ),
            problem: bi(
              "One house sold for three times the others. The average price now looks wrong to the family. You need a second number that resists outliers.",
              "Una casa se vendió por el triple que las demás. Ahora el precio promedio parece incorrecto para la familia. Necesitas un segundo número que resista los valores extremos.",
            ),
            activation: [
              bi("If one value is very large, which changes more: the mean or the median?", "Si un valor es muy grande, ¿qué cambia más: la media o la mediana?"),
              bi("How do you find the middle value of an even number of values?", "¿Cómo encuentras el valor central de una cantidad par de valores?"),
            ],
            theory: [
              {
                heading: bi("Mean", "Media"),
                body: bi(
                  "The mean is the sum divided by the count. It uses every value, so one extreme value pulls it. That is useful for totals and misleading for typical prices.",
                  "La media es la suma dividida por la cantidad. Usa todos los valores, así que un valor extremo la arrastra. Es útil para totales y engañosa para precios típicos.",
                ),
                example: "mean = values.reduce((a, b) => a + b, 0) / values.length",
              },
              {
                heading: bi("Median", "Mediana"),
                body: bi(
                  "Sort the values. With an odd count the median is the middle value. With an even count it is the average of the two middle values. Half the values sit below it, so outliers barely move it.",
                  "Ordena los valores. Con una cantidad impar la mediana es el valor central. Con una cantidad par es el promedio de los dos valores centrales. La mitad de los valores queda debajo, así que los extremos apenas la mueven.",
                ),
                example: "const sorted = [...values].sort((a, b) => a - b);\nconst mid = Math.floor(sorted.length / 2);",
              },
            ],
            guided: [
              bi("Write summarize(values) that returns an object with mean and median.", "Escribe summarize(values) que devuelva un objeto con mean y median."),
              bi("Copy the array before sorting so the caller's data is not changed.", "Copia el arreglo antes de ordenar para no cambiar los datos de quien llama."),
              bi("Print both numbers and compare them for the 12 prices.", "Imprime ambos números y compáralos para los 12 precios."),
            ],
            handsOn: {
              language: "javascript",
              instructions: bi(
                "Complete summarize. The runner prints your result. The checks look for reduce, sort and the word median in your output.",
                "Completa summarize. El ejecutor imprime tu resultado. Las pruebas buscan reduce, sort y la palabra median en tu salida.",
              ),
              starter:
                'const prices = [120000, 135000, 128000, 142000, 390000, 131000, 125000, 138000, 133000, 129000, 141000, 136000];\n\nfunction summarize(values) {\n  // TODO: mean = sum / count\n  // TODO: median = middle of the sorted copy\n  return { mean: 0, median: 0 };\n}\n\nconsole.log("summary:", summarize(prices));\n',
              solution:
                'const prices = [120000, 135000, 128000, 142000, 390000, 131000, 125000, 138000, 133000, 129000, 141000, 136000];\n\nfunction summarize(values) {\n  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;\n  const sorted = [...values].sort((a, b) => a - b);\n  const mid = Math.floor(sorted.length / 2);\n  const median = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];\n  return { mean: Math.round(mean), median };\n}\n\nconsole.log("summary:", summarize(prices));',
              checks: [
                { id: "c1", label: bi("You used reduce for the sum", "Usaste reduce para la suma"), kind: "includes", value: "reduce(" },
                { id: "c2", label: bi("You sorted a copy", "Ordenaste una copia"), kind: "includes", value: "sort(" },
                { id: "c3", label: bi("Your output includes the median", "Tu salida incluye la mediana"), kind: "output_includes", value: "median" },
                { id: "c4", label: bi("No TODO comments left", "No quedan comentarios TODO"), kind: "not_includes", value: "TODO" },
              ],
            },
            criteria: [
              bi("The median is 134000 for this data.", "La mediana es 134000 para estos datos."),
              bi("The original array is not reordered.", "El arreglo original no queda reordenado."),
            ],
            reflection: [
              bi("Which number would you show the family first, and why?", "¿Qué número mostrarías primero a la familia y por qué?"),
              bi("What does a large gap between mean and median tell you?", "¿Qué te dice una gran diferencia entre media y mediana?"),
            ],
            hints: [
              bi("Two separate calculations: one for the mean, one for the median.", "Dos cálculos separados: uno para la media y otro para la mediana."),
              bi("Sum with reduce, divide by values.length.", "Suma con reduce y divide por values.length."),
              bi("Sort a copy with [...values].sort((a, b) => a - b).", "Ordena una copia con [...values].sort((a, b) => a - b)."),
              bi("For an even count, average sorted[mid - 1] and sorted[mid].", "Para una cantidad par, promedia sorted[mid - 1] y sorted[mid]."),
            ],
            offline: true,
          },
          {
            id: "ai-m2",
            title: bi("Clean the data before you trust it", "Limpia los datos antes de confiar en ellos"),
            minutes: 45,
            skills: ["ai-cleaning"],
            building: bi(
              "The cleaning step: keep only rows with a real size and a real price.",
              "El paso de limpieza: conserva solo las filas con tamaño y precio reales.",
            ),
            problem: bi(
              "Some rows have an empty price, one has a price written as text, and one has a size of 0. A model trained on these learns nonsense.",
              "Algunas filas tienen el precio vacío, una tiene el precio escrito como texto y otra tiene tamaño 0. Un modelo entrenado con esto aprende tonterías.",
            ),
            activation: [
              bi("What should happen to a row with a missing price?", "¿Qué debe pasar con una fila sin precio?"),
              bi("Why is a size of 0 impossible for a house sale?", "¿Por qué un tamaño de 0 es imposible para una venta de casa?"),
            ],
            theory: [
              {
                heading: bi("Filter, then convert", "Filtra, luego convierte"),
                body: bi(
                  "Cleaning has two steps. First remove rows that cannot be repaired. Then convert text numbers to real numbers. Doing both at once hides which step failed.",
                  "La limpieza tiene dos pasos. Primero quita las filas que no se pueden reparar. Luego convierte los números en texto a números reales. Hacer ambos a la vez oculta qué paso falló.",
                ),
                example: 'const cleaned = rows\n  .filter((row) => row.size > 0 && row.price !== null)\n  .map((row) => ({ size: Number(row.size), price: Number(row.price) }));',
              },
              {
                heading: bi("Report what you removed", "Informa lo que quitaste"),
                body: bi(
                  "Always count the rows you dropped. If you remove half the data, the result describes a different population. A cleaning step without a count is not reproducible.",
                  "Siempre cuenta las filas que descartaste. Si quitas la mitad de los datos, el resultado describe otra población. Una limpieza sin conteo no es reproducible.",
                ),
                example: "const dropped = rows.length - cleaned.length;",
              },
            ],
            guided: [
              bi("Write cleanRows(rows) that returns only usable rows with numeric size and price.", "Escribe cleanRows(rows) que devuelva solo filas usables con tamaño y precio numéricos."),
              bi("Reject rows with a missing price, a non-numeric price, or a size of 0 or less.", "Rechaza filas con precio faltante, precio no numérico o tamaño de 0 o menos."),
              bi("Print how many rows you kept and how many you dropped.", "Imprime cuántas filas conservaste y cuántas descartaste."),
            ],
            handsOn: {
              language: "javascript",
              instructions: bi(
                "Complete cleanRows. The checks look for filter, Number and your kept count in the output.",
                "Completa cleanRows. Las pruebas buscan filter, Number y tu conteo de filas conservadas en la salida.",
              ),
              starter:
                'const rows = [\n  { size: 80, price: 120000 },\n  { size: 95, price: null },\n  { size: 0, price: 90000 },\n  { size: 110, price: "142000" },\n  { size: 70, price: 99000 },\n  { size: 120, price: "unknown" },\n];\n\nfunction cleanRows(rows) {\n  // TODO: filter unusable rows, then convert size and price to numbers\n  return [];\n}\n\nconst cleaned = cleanRows(rows);\nconsole.log("kept:", cleaned.length, "dropped:", rows.length - cleaned.length);\n',
              solution:
                'const rows = [\n  { size: 80, price: 120000 },\n  { size: 95, price: null },\n  { size: 0, price: 90000 },\n  { size: 110, price: "142000" },\n  { size: 70, price: 99000 },\n  { size: 120, price: "unknown" },\n];\n\nfunction cleanRows(rows) {\n  return rows\n    .filter((row) => row.size > 0 && row.price !== null && !Number.isNaN(Number(row.price)))\n    .map((row) => ({ size: Number(row.size), price: Number(row.price) }));\n}\n\nconst cleaned = cleanRows(rows);\nconsole.log("kept:", cleaned.length, "dropped:", rows.length - cleaned.length);',
              checks: [
                { id: "c1", label: bi("You used filter", "Usaste filter"), kind: "includes", value: "filter(" },
                { id: "c2", label: bi("You converted values with Number", "Convertiste valores con Number"), kind: "includes", value: "Number(" },
                { id: "c3", label: bi("Your output shows 3 kept rows", "Tu salida muestra 3 filas conservadas"), kind: "output_includes", value: "kept: 3" },
                { id: "c4", label: bi("No TODO comments left", "No quedan comentarios TODO"), kind: "not_includes", value: "TODO" },
              ],
            },
            criteria: [
              bi("Rows with a missing or text price are removed.", "Se quitan las filas con precio faltante o en texto."),
              bi("The kept count is reported.", "Se informa el conteo de filas conservadas."),
            ],
            reflection: [
              bi("What if 40 percent of rows had no price? Would you still trust the model?", "¿Y si el 40 por ciento de las filas no tuviera precio? ¿Confiarías en el modelo?"),
              bi("Which is safer: dropping bad rows or guessing their values?", "¿Qué es más seguro: descartar filas malas o adivinar sus valores?"),
            ],
            hints: [
              bi("Two steps: filter first, then map.", "Dos pasos: primero filter, luego map."),
              bi("A price is usable when Number(price) is not NaN.", "Un precio es usable cuando Number(price) no es NaN."),
              bi("A size is usable when it is greater than 0.", "Un tamaño es usable cuando es mayor que 0."),
              bi("Add this check: filter((row) => row.size > 0 && !Number.isNaN(Number(row.price)))", "Agrega esta comprobación: filter((row) => row.size > 0 && !Number.isNaN(Number(row.price)))"),
            ],
            offline: true,
          },
          {
            id: "ai-m3",
            title: bi("Fit a line to the data", "Ajusta una recta a los datos"),
            minutes: 55,
            skills: ["ai-regression", "ai-stats"],
            building: bi(
              "The model itself: a slope and an intercept that turn size into price.",
              "El modelo en sí: una pendiente y una intersección que convierten tamaño en precio.",
            ),
            problem: bi(
              "You want a rule like price = slope × size + intercept. You need to find the slope and intercept that fit the 12 sales best.",
              "Quieres una regla como precio = pendiente × tamaño + intersección. Necesitas encontrar la pendiente y la intersección que mejor se ajusten a las 12 ventas.",
            ),
            activation: [
              bi("If a house 10 square metres larger costs 15000 more, what is the slope?", "Si una casa 10 metros cuadrados más grande cuesta 15000 más, ¿cuál es la pendiente?"),
              bi("What does the intercept mean when size is 0?", "¿Qué significa la intersección cuando el tamaño es 0?"),
            ],
            theory: [
              {
                heading: bi("The line", "La recta"),
                body: bi(
                  "A line predicts y from x with y = slope × x + intercept. The slope is the price change per square metre. The intercept is the predicted price at size 0, which is often meaningless in reality.",
                  "Una recta predice y a partir de x con y = pendiente × x + intersección. La pendiente es el cambio de precio por metro cuadrado. La intersección es el precio predicho con tamaño 0, que a menudo no tiene sentido en la realidad.",
                ),
                example: "const predict = (size) => slope * size + intercept;",
              },
              {
                heading: bi("Least squares", "Mínimos cuadrados"),
                body: bi(
                  "The best line makes the squared vertical distances to the points as small as possible. The formula is slope = Σ((x − x̄)(y − ȳ)) / Σ((x − x̄)²), and intercept = ȳ − slope × x̄. Squaring punishes large misses more than small ones.",
                  "La mejor recta hace que las distancias verticales al cuadrado a los puntos sean lo más pequeñas posible. La fórmula es pendiente = Σ((x − x̄)(y − ȳ)) / Σ((x − x̄)²) e intersección = ȳ − pendiente × x̄. Elevar al cuadrado castiga más los errores grandes.",
                ),
                example: "const num = points.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0);\nconst den = points.reduce((s, p) => s + (p.x - mx) ** 2, 0);",
              },
            ],
            guided: [
              bi("Compute the mean of sizes and the mean of prices.", "Calcula la media de los tamaños y la media de los precios."),
              bi("Compute the numerator and the denominator of the slope.", "Calcula el numerador y el denominador de la pendiente."),
              bi("Return slope and intercept, then predict the price of a 100 square metre house.", "Devuelve pendiente e intersección y luego predice el precio de una casa de 100 metros cuadrados."),
            ],
            handsOn: {
              language: "javascript",
              instructions: bi(
                "Complete fitLine(points). The checks look for reduce, a return value and slope in your output.",
                "Completa fitLine(points). Las pruebas buscan reduce, un valor de retorno y slope en tu salida.",
              ),
              starter:
                'const points = [\n  { x: 80, y: 120000 },\n  { x: 110, y: 142000 },\n  { x: 70, y: 99000 },\n  { x: 95, y: 131000 },\n];\n\nfunction fitLine(points) {\n  // TODO: means, numerator, denominator, slope, intercept\n  return { slope: 0, intercept: 0 };\n}\n\nconst model = fitLine(points);\nconsole.log("slope:", Math.round(model.slope), "intercept:", Math.round(model.intercept));\nconsole.log("prediction for 100 m2:", Math.round(model.slope * 100 + model.intercept));\n',
              solution:
                'const points = [\n  { x: 80, y: 120000 },\n  { x: 110, y: 142000 },\n  { x: 70, y: 99000 },\n  { x: 95, y: 131000 },\n];\n\nfunction fitLine(points) {\n  const n = points.length;\n  const mx = points.reduce((s, p) => s + p.x, 0) / n;\n  const my = points.reduce((s, p) => s + p.y, 0) / n;\n  const num = points.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0);\n  const den = points.reduce((s, p) => s + (p.x - mx) ** 2, 0);\n  const slope = num / den;\n  const intercept = my - slope * mx;\n  return { slope, intercept };\n}\n\nconst model = fitLine(points);\nconsole.log("slope:", Math.round(model.slope), "intercept:", Math.round(model.intercept));\nconsole.log("prediction for 100 m2:", Math.round(model.slope * 100 + model.intercept));',
              checks: [
                { id: "c1", label: bi("You used reduce", "Usaste reduce"), kind: "includes", value: "reduce(" },
                { id: "c2", label: bi("You returned slope and intercept", "Devolviste pendiente e intersección"), kind: "includes", value: "return { slope" },
                { id: "c3", label: bi("Your output includes the slope", "Tu salida incluye la pendiente"), kind: "output_includes", value: "slope:" },
                { id: "c4", label: bi("No TODO comments left", "No quedan comentarios TODO"), kind: "not_includes", value: "TODO" },
              ],
            },
            criteria: [
              bi("The slope is positive and close to 1400 per square metre.", "La pendiente es positiva y cercana a 1400 por metro cuadrado."),
              bi("The prediction for 100 square metres is close to 134000.", "La predicción para 100 metros cuadrados es cercana a 134000."),
            ],
            reflection: [
              bi("Why does squaring the errors change which line wins?", "¿Por qué elevar los errores al cuadrado cambia qué recta gana?"),
              bi("Is the intercept a real price? Explain.", "¿La intersección es un precio real? Explica."),
            ],
            hints: [
              bi("You need four sums: x, y, (x − x̄)(y − ȳ), and (x − x̄)².", "Necesitas cuatro sumas: x, y, (x − x̄)(y − ȳ) y (x − x̄)²."),
              bi("Compute the means first, then reuse them in both sums.", "Calcula las medias primero y reutilízalas en ambas sumas."),
              bi("slope = numerator / denominator, intercept = meanY − slope × meanX.", "pendiente = numerador / denominador, intersección = mediaY − pendiente × mediaX."),
              bi("Use these lines: const intercept = my - slope * mx; return { slope, intercept };", "Usa estas líneas: const intercept = my - slope * mx; return { slope, intercept };"),
            ],
            offline: true,
          },
          {
            id: "ai-m4",
            title: bi("Measure how wrong the model is", "Mide cuánto se equivoca el modelo"),
            minutes: 45,
            skills: ["ai-evaluation", "ai-regression"],
            building: bi(
              "The honest part: one number that says how far the predictions are from real prices.",
              "La parte honesta: un número que dice cuánto se alejan las predicciones de los precios reales.",
            ),
            problem: bi(
              "The family asks: is this model good? You cannot answer with a slope. You need an error in the same unit as the price.",
              "La familia pregunta: ¿este modelo es bueno? No puedes responder con una pendiente. Necesitas un error en la misma unidad que el precio.",
            ),
            activation: [
              bi("If a prediction is 5000 too high and another is 5000 too low, what is the average error?", "Si una predicción es 5000 más alta y otra 5000 más baja, ¿cuál es el error promedio?"),
              bi("Why is an average of raw errors misleading?", "¿Por qué es engañoso un promedio de errores sin signo corregido?"),
            ],
            theory: [
              {
                heading: bi("RMSE", "RMSE (raíz del error cuadrático medio)"),
                body: bi(
                  "Root mean squared error takes each error, squares it, averages the squares, then takes the square root. The result is in the same unit as the price. Positive and negative errors cannot cancel because they are squared first.",
                  "El error cuadrático medio toma cada error, lo eleva al cuadrado, promedia los cuadrados y luego saca la raíz cuadrada. El resultado está en la misma unidad que el precio. Los errores positivos y negativos no se cancelan porque primero se elevan al cuadrado.",
                ),
                example: "const mse = errors.reduce((s, e) => s + e ** 2, 0) / errors.length;\nconst rmse = Math.sqrt(mse);",
              },
              {
                heading: bi("Compare with a baseline", "Compara con una referencia"),
                body: bi(
                  "An error alone means little. Compare it with the simplest possible model: always predict the mean price. If your model is not better than that, it learned nothing useful.",
                  "Un error solo significa poco. Compáralo con el modelo más simple posible: predecir siempre el precio medio. Si tu modelo no es mejor que eso, no aprendió nada útil.",
                ),
                example: "const baseline = prices.map(() => meanPrice);",
              },
            ],
            guided: [
              bi("Write rmse(actual, predicted) that returns one number.", "Escribe rmse(actual, predicted) que devuelva un número."),
              bi("Compute the baseline error using the mean price.", "Calcula el error de referencia usando el precio medio."),
              bi("Print both errors and say which model is better.", "Imprime ambos errores y di qué modelo es mejor."),
            ],
            handsOn: {
              language: "javascript",
              instructions: bi(
                "Complete rmse and print the model error next to the baseline error. The checks look for Math.sqrt, squaring and rmse in your output.",
                "Completa rmse e imprime el error del modelo junto al error de referencia. Las pruebas buscan Math.sqrt, elevar al cuadrado y rmse en tu salida.",
              ),
              starter:
                'const actual = [120000, 142000, 99000, 131000];\nconst predicted = [122000, 140000, 103000, 129000];\n\nfunction rmse(actual, predicted) {\n  // TODO: squared errors, mean, square root\n  return 0;\n}\n\nconst meanPrice = actual.reduce((s, v) => s + v, 0) / actual.length;\nconst baseline = actual.map(() => meanPrice);\nconsole.log("rmse model:", Math.round(rmse(actual, predicted)));\nconsole.log("rmse baseline:", Math.round(rmse(actual, baseline)));\n',
              solution:
                'const actual = [120000, 142000, 99000, 131000];\nconst predicted = [122000, 140000, 103000, 129000];\n\nfunction rmse(actual, predicted) {\n  const squared = actual.map((value, i) => (value - predicted[i]) ** 2);\n  const mean = squared.reduce((s, v) => s + v, 0) / squared.length;\n  return Math.sqrt(mean);\n}\n\nconst meanPrice = actual.reduce((s, v) => s + v, 0) / actual.length;\nconst baseline = actual.map(() => meanPrice);\nconsole.log("rmse model:", Math.round(rmse(actual, predicted)));\nconsole.log("rmse baseline:", Math.round(rmse(actual, baseline)));',
              checks: [
                { id: "c1", label: bi("You used Math.sqrt", "Usaste Math.sqrt"), kind: "includes", value: "Math.sqrt" },
                { id: "c2", label: bi("You squared the errors", "Elevaste los errores al cuadrado"), kind: "includes", value: "** 2" },
                { id: "c3", label: bi("Your output includes rmse", "Tu salida incluye rmse"), kind: "output_includes", value: "rmse" },
                { id: "c4", label: bi("No TODO comments left", "No quedan comentarios TODO"), kind: "not_includes", value: "TODO" },
              ],
            },
            criteria: [
              bi("The model error is lower than the baseline error.", "El error del modelo es menor que el error de referencia."),
              bi("You can state the error in the same unit as the price.", "Puedes expresar el error en la misma unidad que el precio."),
            ],
            reflection: [
              bi("Write one sentence to the family about what this model cannot see.", "Escribe una frase a la familia sobre lo que este modelo no puede ver."),
              bi("What extra data would make the prediction more useful?", "¿Qué datos adicionales harían la predicción más útil?"),
            ],
            hints: [
              bi("Three steps: square each error, average them, take the square root.", "Tres pasos: eleva cada error al cuadrado, promedia y saca la raíz cuadrada."),
              bi("Use map to pair actual and predicted values.", "Usa map para emparejar valores reales y predichos."),
              bi("Math.sqrt(meanOfSquares) gives the error in price units.", "Math.sqrt(promedioDeCuadrados) da el error en unidades de precio."),
              bi("Use this line: const squared = actual.map((v, i) => (v - predicted[i]) ** 2);", "Usa esta línea: const squared = actual.map((v, i) => (v - predicted[i]) ** 2);"),
            ],
            offline: true,
          },
        ],
      },
    },
  ],
};
