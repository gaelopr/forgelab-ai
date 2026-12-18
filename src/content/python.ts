import type { LearningPath } from "./types";

const bi = (en: string, es: string) => ({ en, es });

export const pythonPath: LearningPath = {
  id: "python-expense-tracker",
  title: bi("Build a personal expense tracker", "Crea tu propio registro de gastos"),
  tagline: bi(
    "Learn Python by building the tool you actually need: a tracker that tells you where your money goes.",
    "Aprende Python construyendo la herramienta que necesitas: un registro que te dice a dónde va tu dinero.",
  ),
  domain: "programming",
  level: bi("Beginner", "Principiante"),
  hours: 14,
  skills: [
    {
      id: "py-variables",
      label: bi("Variables and data types", "Variables y tipos de datos"),
      why: bi(
        "Every program stores values. You need to know what a value is before you can trust a total.",
        "Todo programa guarda valores. Debes saber qué es un valor antes de confiar en un total.",
      ),
    },
    {
      id: "py-control",
      label: bi("Conditions and functions", "Condiciones y funciones"),
      why: bi(
        "Real input is messy. Conditions protect your program and functions keep it readable.",
        "Los datos reales son desordenados. Las condiciones protegen tu programa y las funciones lo mantienen legible.",
      ),
    },
    {
      id: "py-collections",
      label: bi("Lists and dictionaries", "Listas y diccionarios"),
      why: bi(
        "A tracker holds many expenses. Collections let you group and total them.",
        "Un registro guarda muchos gastos. Las colecciones te permiten agruparlos y sumarlos.",
      ),
    },
    {
      id: "py-files",
      label: bi("Files and error handling", "Archivos y manejo de errores"),
      why: bi(
        "Progress that disappears is not progress. Files keep your data and errors keep it safe.",
        "El progreso que desaparece no es progreso. Los archivos guardan tus datos y los errores los protegen.",
      ),
    },
  ],
  stages: [
    {
      id: "py-stage-1",
      title: bi("Stage 1 — Make it work", "Etapa 1 — Hazlo funcionar"),
      summary: bi(
        "Build the core of the tracker: record an expense, validate it, list it, and save it.",
        "Construye el núcleo del registro: registra un gasto, valídalo, lístalo y guárdalo.",
      ),
      project: {
        id: "py-expense-tracker",
        title: bi("The expense tracker", "El registro de gastos"),
        problem: bi(
          "A student earns a small amount each month and never knows where it went. Paper notes get lost and phone apps need constant internet.",
          "Un estudiante gana poco cada mes y nunca sabe en qué se fue. Las notas de papel se pierden y las apps del teléfono necesitan internet constante.",
        ),
        objective: bi(
          "Write a Python program that records expenses, totals them by category, and saves them to a file you can open again tomorrow.",
          "Escribe un programa en Python que registre gastos, los sume por categoría y los guarde en un archivo que puedas abrir mañana.",
        ),
        deliverable: bi(
          "A working expense.py file plus a saved expenses.json file that survives a restart.",
          "Un archivo expense.py que funciona y un archivo expenses.json que se conserva al reiniciar.",
        ),
        milestones: [
          {
            id: "py-m1",
            title: bi("Store one expense", "Guarda un gasto"),
            minutes: 35,
            skills: ["py-variables"],
            building: bi(
              "The first screen of your tracker: one expense, entered and totalled for a week.",
              "La primera pantalla de tu registro: un gasto, ingresado y sumado para una semana.",
            ),
            problem: bi(
              "Lunch costs 2.50 and you buy it 5 days a week. You need the weekly cost, shown to the cent, without a calculator.",
              "El almuerzo cuesta 2.50 y lo compras 5 días a la semana. Necesitas el costo semanal, con centavos exactos, sin calculadora.",
            ),
            activation: [
              bi(
                "If a shop charges 2.50 five times, what do you expect to pay in total?",
                "Si una tienda cobra 2.50 cinco veces, ¿cuánto esperas pagar en total?",
              ),
              bi(
                "Have you ever seen a price like 0.30000000000000004 on a screen? What caused it?",
                "¿Has visto un precio como 0.30000000000000004 en una pantalla? ¿Qué lo causó?",
              ),
            ],
            theory: [
              {
                heading: bi("A variable is a labelled box", "Una variable es una caja con etiqueta"),
                body: bi(
                  "A variable stores a value under a name. Python works out the type from the value: text is a string, a whole number is an int, a number with a decimal point is a float. You read the value by using the name.",
                  "Una variable guarda un valor bajo un nombre. Python deduce el tipo del valor: el texto es una cadena, un número entero es un int y un número con decimales es un float. Lees el valor usando el nombre.",
                ),
                example: 'name = "Lunch"\namount = 2.50\ndays = 5\nprint(name, amount * days)',
              },
              {
                heading: bi("Money and floating point", "Dinero y punto flotante"),
                body: bi(
                  "Computers store decimals in binary, so some values cannot be exact. 0.1 + 0.2 prints 0.30000000000000004. For display, round to 2 decimals. For real financial systems, store cents as whole numbers instead.",
                  "Los computadores guardan decimales en binario, así que algunos valores no son exactos. 0.1 + 0.2 imprime 0.30000000000000004. Para mostrar, redondea a 2 decimales. En sistemas financieros reales, guarda centavos como números enteros.",
                ),
                example: 'print(0.1 + 0.2)\nprint(round(0.1 + 0.2, 2))',
              },
              {
                heading: bi("f-strings put values inside text", "Los f-strings ponen valores dentro del texto"),
                body: bi(
                  "An f-string starts with f and uses braces to insert a value. You can format a number to two decimals with :.2f.",
                  "Un f-string empieza con f y usa llaves para insertar un valor. Puedes formatear un número a dos decimales con :.2f.",
                ),
                example: 'print(f"{name} costs {weekly:.2f} per week")',
              },
            ],
            guided: [
              bi(
                "Create three variables: the expense name, the amount, and the number of days.",
                "Crea tres variables: el nombre del gasto, el monto y el número de días.",
              ),
              bi(
                "Multiply amount by days and store the result in weekly. Wrap it in round(..., 2).",
                "Multiplica el monto por los días y guarda el resultado en weekly. Envuélvelo en round(..., 2).",
              ),
              bi(
                "Print one sentence with an f-string. Run it and change the amount to see the sentence change.",
                "Imprime una frase con un f-string. Ejecútalo y cambia el monto para ver cómo cambia la frase.",
              ),
            ],
            handsOn: {
              language: "python",
              instructions: bi(
                "Write a script that stores one expense, calculates the weekly cost rounded to 2 decimals, and prints one sentence with an f-string. OPENLEARN checks the structure of your code. To run it, download the file and use python on your device.",
                "Escribe un script que guarde un gasto, calcule el costo semanal redondeado a 2 decimales e imprima una frase con un f-string. OPENLEARN revisa la estructura de tu código. Para ejecutarlo, descarga el archivo y usa python en tu dispositivo.",
              ),
              starter:
                '# Expense tracker — milestone 1\n# 1. Store the name, the amount and the days\n\n# 2. Calculate the weekly cost and round it\n\n# 3. Print one sentence with an f-string\n',
              solution:
                'expense = "Lunch"\namount = 2.50\ndays = 5\nweekly = round(amount * days, 2)\nprint(f"{expense} costs {weekly:.2f} per week")',
              checks: [
                { id: "c1", label: bi("You used round()", "Usaste round()"), kind: "includes", value: "round(" },
                { id: "c2", label: bi("You used an f-string", "Usaste un f-string"), kind: "regex", value: 'f"[^"]*\\{' },
                { id: "c3", label: bi("You printed the result", "Imprimiste el resultado"), kind: "includes", value: "print(" },
                { id: "c4", label: bi("You wrote at least 4 lines of code", "Escribiste al menos 4 líneas de código"), kind: "min_lines", value: "4" },
              ],
            },
            criteria: [
              bi("The total is rounded to two decimals.", "El total está redondeado a dos decimales."),
              bi("The printed sentence contains the expense name and the total.", "La frase impresa contiene el nombre del gasto y el total."),
            ],
            reflection: [
              bi(
                "Why does 0.1 + 0.2 not print 0.3? Explain it in your own words.",
                "¿Por qué 0.1 + 0.2 no imprime 0.3? Explícalo con tus palabras.",
              ),
              bi(
                "What would change if you stored cents as whole numbers instead?",
                "¿Qué cambiaría si guardaras centavos como números enteros?",
              ),
            ],
            hints: [
              bi("You need three values and one calculation. Start with the names.", "Necesitas tres valores y un cálculo. Empieza por los nombres."),
              bi("The calculation is amount * days. Wrap it in round().", "El cálculo es amount * days. Envuélvelo en round()."),
              bi('An f-string looks like f"{name} costs {weekly}".', 'Un f-string se ve así: f"{name} costs {weekly}".'),
              bi('Try: weekly = round(amount * days, 2) then print(f"{expense} costs {weekly:.2f} per week").', 'Prueba: weekly = round(amount * days, 2) y luego print(f"{expense} costs {weekly:.2f} per week").'),
            ],
            offline: true,
          },
          {
            id: "py-m2",
            title: bi("Validate input with functions", "Valida la entrada con funciones"),
            minutes: 45,
            skills: ["py-control", "py-variables"],
            building: bi(
              "The part of the tracker that accepts a new expense and refuses impossible values.",
              "La parte del registro que acepta un gasto nuevo y rechaza valores imposibles.",
            ),
            problem: bi(
              "A friend types -5 as an amount and the total becomes wrong. You need one function that checks an amount and one that adds a valid expense.",
              "Un amigo escribe -5 como monto y el total queda mal. Necesitas una función que revise el monto y otra que agregue un gasto válido.",
            ),
            activation: [
              bi("What values should an expense amount never have?", "¿Qué valores nunca debería tener un monto de gasto?"),
              bi("If you had to reuse the same check five times, what would you do?", "Si tuvieras que repetir la misma revisión cinco veces, ¿qué harías?"),
            ],
            theory: [
              {
                heading: bi("Functions name a block of work", "Las funciones nombran un bloque de trabajo"),
                body: bi(
                  "def creates a function. Parameters are the inputs, return sends a value back. A function that returns a value can be tested and reused. A function that only prints cannot.",
                  "def crea una función. Los parámetros son las entradas y return devuelve un valor. Una función que devuelve un valor se puede probar y reutilizar. Una que solo imprime, no.",
                ),
                example: 'def is_valid_amount(amount):\n    return amount > 0 and amount < 100000',
              },
              {
                heading: bi("Conditions choose a path", "Las condiciones eligen un camino"),
                body: bi(
                  "if runs a block only when a test is true. elif checks another test. else covers everything left. Keep each test small and readable.",
                  "if ejecuta un bloque solo cuando una prueba es verdadera. elif revisa otra prueba. else cubre el resto. Mantén cada prueba pequeña y legible.",
                ),
                example: 'if amount <= 0:\n    print("Amount must be positive")\nelse:\n    total = total + amount',
              },
            ],
            guided: [
              bi("Write is_valid_amount(amount) that returns True only for positive numbers.", "Escribe is_valid_amount(amount) que devuelva True solo para números positivos."),
              bi("Write add_expense(expenses, name, amount) that returns the list unchanged when the amount is invalid.", "Escribe add_expense(expenses, name, amount) que devuelva la lista sin cambios cuando el monto no es válido."),
              bi("Call both functions with a valid and an invalid amount and print the results.", "Llama a ambas funciones con un monto válido y uno inválido e imprime los resultados."),
            ],
            handsOn: {
              language: "python",
              instructions: bi(
                "Complete the two functions. Keep the starter comments. The checks look for a function, a condition and a return value.",
                "Completa las dos funciones. Conserva los comentarios iniciales. Las pruebas buscan una función, una condición y un valor de retorno.",
              ),
              starter:
                'expenses = []\n\ndef is_valid_amount(amount):\n    # TODO: return True only when amount is greater than 0\n    pass\n\ndef add_expense(expenses, name, amount):\n    # TODO: if the amount is valid, append a dictionary and return the list\n    pass\n\nprint(add_expense(expenses, "Lunch", 2.5))\nprint(add_expense(expenses, "Bad", -5))\n',
              solution:
                'expenses = []\n\ndef is_valid_amount(amount):\n    return amount > 0\n\ndef add_expense(expenses, name, amount):\n    if is_valid_amount(amount):\n        expenses.append({"name": name, "amount": amount})\n    return expenses\n\nprint(add_expense(expenses, "Lunch", 2.5))\nprint(add_expense(expenses, "Bad", -5))',
              checks: [
                { id: "c1", label: bi("You defined a function", "Definiste una función"), kind: "includes", value: "def " },
                { id: "c2", label: bi("You used a condition", "Usaste una condición"), kind: "includes", value: "if " },
                { id: "c3", label: bi("You returned a value", "Devolviste un valor"), kind: "includes", value: "return" },
                { id: "c4", label: bi("No TODO comments left", "No quedan comentarios TODO"), kind: "not_includes", value: "TODO" },
              ],
            },
            criteria: [
              bi("An invalid amount does not change the list.", "Un monto inválido no cambia la lista."),
              bi("A valid amount adds one dictionary.", "Un monto válido agrega un diccionario."),
            ],
            reflection: [
              bi("Why is returning a value better than printing inside the function?", "¿Por qué devolver un valor es mejor que imprimir dentro de la función?"),
              bi("What other invalid input should the tracker refuse?", "¿Qué otra entrada inválida debería rechazar el registro?"),
            ],
            hints: [
              bi("A function starts with def and ends with a return.", "Una función empieza con def y termina con un return."),
              bi("The test is amount > 0. Use it inside if.", "La prueba es amount > 0. Úsala dentro de if."),
              bi("A dictionary for one expense looks like {\"name\": name, \"amount\": amount}.", "Un diccionario para un gasto se ve así: {\"name\": name, \"amount\": amount}."),
              bi("Inside add_expense: if is_valid_amount(amount): expenses.append(...) then return expenses.", "Dentro de add_expense: if is_valid_amount(amount): expenses.append(...) y luego return expenses."),
            ],
            offline: true,
          },
          {
            id: "py-m3",
            title: bi("Total many expenses by category", "Suma muchos gastos por categoría"),
            minutes: 50,
            skills: ["py-collections", "py-control"],
            building: bi(
              "The summary screen: every expense listed, and a total for each category.",
              "La pantalla de resumen: cada gasto listado y un total por categoría.",
            ),
            problem: bi(
              "You now have 30 expenses. You need the total per category, and the biggest expense, without reading the list by hand.",
              "Ahora tienes 30 gastos. Necesitas el total por categoría y el gasto más grande, sin leer la lista a mano.",
            ),
            activation: [
              bi("How would you total the food expenses if they were written on paper?", "¿Cómo sumarías los gastos de comida si estuvieran escritos en papel?"),
              bi("What is the difference between a list and a dictionary?", "¿Cuál es la diferencia entre una lista y un diccionario?"),
            ],
            theory: [
              {
                heading: bi("Lists hold order, dictionaries hold keys", "Las listas guardan orden, los diccionarios guardan claves"),
                body: bi(
                  "A list keeps items in order and you reach them by position. A dictionary maps a key to a value, so you reach a total by category name. A list of dictionaries is the natural shape for records.",
                  "Una lista mantiene el orden y accedes por posición. Un diccionario relaciona una clave con un valor, así accedes a un total por nombre de categoría. Una lista de diccionarios es la forma natural de los registros.",
                ),
                example: 'expenses = [{"name": "Lunch", "amount": 2.5, "category": "food"}]\nexpenses[0]["amount"]',
              },
              {
                heading: bi("Loops and accumulation", "Bucles y acumulación"),
                body: bi(
                  "A for loop visits each item once. To total by category, start with an empty dictionary and add to the value for that key. Use .get(key, 0) so the first expense does not fail.",
                  "Un bucle for visita cada elemento una vez. Para sumar por categoría, empieza con un diccionario vacío y suma al valor de esa clave. Usa .get(clave, 0) para que el primer gasto no falle.",
                ),
                example: 'totals = {}\nfor e in expenses:\n    totals[e["category"]] = totals.get(e["category"], 0) + e["amount"]',
              },
            ],
            guided: [
              bi("Build a list of at least four expenses with name, amount and category.", "Crea una lista de al menos cuatro gastos con nombre, monto y categoría."),
              bi("Loop once and fill a totals dictionary.", "Recorre la lista una vez y llena un diccionario totals."),
              bi("Print each category and its total, then print the largest single expense.", "Imprime cada categoría con su total y luego el gasto individual más grande."),
            ],
            handsOn: {
              language: "python",
              instructions: bi(
                "Write totals_by_category(expenses) that returns a dictionary of category totals. Add at least four expenses and print the result.",
                "Escribe totals_by_category(expenses) que devuelva un diccionario de totales por categoría. Agrega al menos cuatro gastos e imprime el resultado.",
              ),
              starter:
                'expenses = [\n    {"name": "Lunch", "amount": 2.5, "category": "food"},\n    {"name": "Bus", "amount": 1.0, "category": "transport"},\n]\n\ndef totals_by_category(expenses):\n    totals = {}\n    # TODO: loop and add each amount to its category\n    return totals\n\nprint(totals_by_category(expenses))\n',
              solution:
                'expenses = [\n    {"name": "Lunch", "amount": 2.5, "category": "food"},\n    {"name": "Bus", "amount": 1.0, "category": "transport"},\n    {"name": "Rice", "amount": 3.0, "category": "food"},\n    {"name": "Data", "amount": 4.0, "category": "phone"},\n]\n\ndef totals_by_category(expenses):\n    totals = {}\n    for expense in expenses:\n        category = expense["category"]\n        totals[category] = totals.get(category, 0) + expense["amount"]\n    return totals\n\nprint(totals_by_category(expenses))',
              checks: [
                { id: "c1", label: bi("You used a for loop", "Usaste un bucle for"), kind: "includes", value: "for " },
                { id: "c2", label: bi("You used .get() with a default", "Usaste .get() con un valor por defecto"), kind: "includes", value: ".get(" },
                { id: "c3", label: bi("You returned the totals", "Devolviste los totales"), kind: "includes", value: "return totals" },
                { id: "c4", label: bi("You added at least four expenses", "Agregaste al menos cuatro gastos"), kind: "min_lines", value: "8" },
              ],
            },
            criteria: [
              bi("Food totals 5.5 in the example data.", "Comida suma 5.5 en los datos de ejemplo."),
              bi("The function works when a category appears for the first time.", "La función funciona cuando una categoría aparece por primera vez."),
            ],
            reflection: [
              bi("What happens if you remove .get() and use totals[category] directly?", "¿Qué pasa si quitas .get() y usas totals[category] directamente?"),
              bi("How would you show the categories from largest to smallest?", "¿Cómo mostrarías las categorías de mayor a menor?"),
            ],
            hints: [
              bi("You need one loop and one dictionary.", "Necesitas un bucle y un diccionario."),
              bi("Read the category from each expense, then add the amount to that key.", "Lee la categoría de cada gasto y suma el monto a esa clave."),
              bi("totals.get(category, 0) gives 0 the first time a category appears.", "totals.get(category, 0) da 0 la primera vez que aparece una categoría."),
              bi("Use this update line: totals[category] = totals.get(category, 0) + expense[\"amount\"]", "Usa esta línea de actualización: totals[category] = totals.get(category, 0) + expense[\"amount\"]"),
            ],
            offline: true,
          },
          {
            id: "py-m4",
            title: bi("Save the data and survive bad input", "Guarda los datos y resiste entradas malas"),
            minutes: 55,
            skills: ["py-files", "py-collections"],
            building: bi(
              "The storage layer: your expenses survive closing the program, and a broken file does not crash it.",
              "La capa de almacenamiento: tus gastos sobreviven al cerrar el programa y un archivo dañado no lo bloquea.",
            ),
            problem: bi(
              "Every time you close the program, your expenses disappear. And if the file is empty or damaged, the program stops with a long error.",
              "Cada vez que cierras el programa, tus gastos desaparecen. Y si el archivo está vacío o dañado, el programa se detiene con un error largo.",
            ),
            activation: [
              bi("Where should data live so it is still there tomorrow?", "¿Dónde deben vivir los datos para que sigan ahí mañana?"),
              bi("What should a program do when a file is missing?", "¿Qué debe hacer un programa cuando falta un archivo?"),
            ],
            theory: [
              {
                heading: bi("JSON is text that keeps structure", "JSON es texto que conserva la estructura"),
                body: bi(
                  "json.dumps turns Python data into text. json.loads turns it back. Write with a with block so the file closes even if an error happens.",
                  "json.dumps convierte datos de Python en texto. json.loads los convierte de vuelta. Escribe con un bloque with para que el archivo se cierre aunque ocurra un error.",
                ),
                example: 'import json\nwith open("expenses.json", "w") as f:\n    json.dump(expenses, f)',
              },
              {
                heading: bi("try and except keep the program alive", "try y except mantienen vivo el programa"),
                body: bi(
                  "Put the risky line inside try. Handle the specific error in except. Catch FileNotFoundError and json.JSONDecodeError separately so you know what went wrong.",
                  "Pon la línea riesgosa dentro de try. Maneja el error específico en except. Captura FileNotFoundError y json.JSONDecodeError por separado para saber qué falló.",
                ),
                example: 'try:\n    with open("expenses.json") as f:\n        expenses = json.load(f)\nexcept FileNotFoundError:\n    expenses = []',
              },
            ],
            guided: [
              bi("Write load_expenses(path) that returns an empty list when the file is missing or invalid.", "Escribe load_expenses(path) que devuelva una lista vacía cuando el archivo falta o no es válido."),
              bi("Write save_expenses(path, expenses) that writes JSON.", "Escribe save_expenses(path, expenses) que escriba JSON."),
              bi("Add one expense, save, load again and print the count.", "Agrega un gasto, guarda, carga de nuevo e imprime la cantidad."),
            ],
            handsOn: {
              language: "python",
              instructions: bi(
                "Complete load_expenses and save_expenses. The checks look for JSON, a with block, try and except.",
                "Completa load_expenses y save_expenses. Las pruebas buscan JSON, un bloque with, try y except.",
              ),
              starter:
                'import json\n\ndef load_expenses(path):\n    # TODO: open the file, load JSON, return the list\n    # TODO: return [] when the file is missing or broken\n    pass\n\ndef save_expenses(path, expenses):\n    # TODO: write the list as JSON\n    pass\n\nexpenses = load_expenses("expenses.json")\nexpenses.append({"name": "Lunch", "amount": 2.5, "category": "food"})\nsave_expenses("expenses.json", expenses)\nprint(len(load_expenses("expenses.json")))\n',
              solution:
                'import json\n\ndef load_expenses(path):\n    try:\n        with open(path) as f:\n            return json.load(f)\n    except (FileNotFoundError, json.JSONDecodeError):\n        return []\n\ndef save_expenses(path, expenses):\n    with open(path, "w") as f:\n        json.dump(expenses, f)\n\nexpenses = load_expenses("expenses.json")\nexpenses.append({"name": "Lunch", "amount": 2.5, "category": "food"})\nsave_expenses("expenses.json", expenses)\nprint(len(load_expenses("expenses.json")))',
              checks: [
                { id: "c1", label: bi("You imported json", "Importaste json"), kind: "includes", value: "import json" },
                { id: "c2", label: bi("You used a with block", "Usaste un bloque with"), kind: "includes", value: "with open(" },
                { id: "c3", label: bi("You handled an error", "Manejaste un error"), kind: "includes", value: "except" },
                { id: "c4", label: bi("You used try", "Usaste try"), kind: "includes", value: "try:" },
                { id: "c5", label: bi("No TODO comments left", "No quedan comentarios TODO"), kind: "not_includes", value: "TODO" },
              ],
            },
            criteria: [
              bi("A missing file returns an empty list, not a crash.", "Un archivo faltante devuelve una lista vacía, no un fallo."),
              bi("Saved data loads back with the same values.", "Los datos guardados se cargan con los mismos valores."),
            ],
            reflection: [
              bi("Why catch two different errors instead of one broad except?", "¿Por qué capturar dos errores distintos en lugar de un except amplio?"),
              bi("What would you add to make this a real app for a phone?", "¿Qué agregarías para convertirlo en una app real para teléfono?"),
            ],
            hints: [
              bi("Start with import json at the top.", "Empieza con import json al inicio."),
              bi("Use with open(path) as f: and json.load(f).", "Usa with open(path) as f: y json.load(f)."),
              bi("Wrap the open in try and catch FileNotFoundError.", "Envuelve el open en try y captura FileNotFoundError."),
              bi("Handle both errors with: except (FileNotFoundError, json.JSONDecodeError): return []", "Maneja ambos errores con: except (FileNotFoundError, json.JSONDecodeError): return []"),
            ],
            offline: true,
          },
        ],
      },
    },
  ],
};
