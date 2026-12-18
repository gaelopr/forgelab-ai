import type { LearningPath } from "./types";

const bi = (en: string, es: string) => ({ en, es });

export const webPath: LearningPath = {
  id: "web-productivity-app",
  title: bi("Build your first web app", "Crea tu primera aplicación web"),
  tagline: bi(
    "Go from an empty file to a working focus board you can install on your phone.",
    "Pasa de un archivo vacío a un tablero de enfoque que puedes instalar en tu teléfono.",
  ),
  domain: "web",
  level: bi("Beginner", "Principiante"),
  hours: 16,
  skills: [
    {
      id: "web-html",
      label: bi("Semantic HTML", "HTML semántico"),
      why: bi(
        "Structure is what screen readers, search engines and slow phones all depend on.",
        "La estructura es de lo que dependen los lectores de pantalla, los buscadores y los teléfonos lentos.",
      ),
    },
    {
      id: "web-css",
      label: bi("Responsive CSS layout", "Diseño CSS adaptable"),
      why: bi(
        "Most learners use a small screen. A layout that works there works everywhere.",
        "La mayoría de estudiantes usa una pantalla pequeña. Un diseño que funciona ahí funciona en todas partes.",
      ),
    },
    {
      id: "web-dom",
      label: bi("DOM and events", "DOM y eventos"),
      why: bi(
        "This is how a page becomes an application that reacts to a person.",
        "Así una página se convierte en una aplicación que reacciona a una persona.",
      ),
    },
    {
      id: "web-state",
      label: bi("State and local storage", "Estado y almacenamiento local"),
      why: bi(
        "A tool that forgets your work every refresh is not a tool.",
        "Una herramienta que olvida tu trabajo en cada recarga no es una herramienta.",
      ),
    },
  ],
  stages: [
    {
      id: "web-stage-1",
      title: bi("Stage 1 — Build the focus board", "Etapa 1 — Construye el tablero de enfoque"),
      summary: bi(
        "Structure, style, then make it interactive and persistent.",
        "Estructura, estilo y luego hazlo interactivo y persistente.",
      ),
      project: {
        id: "web-focus-board",
        title: bi("The daily focus board", "El tablero de enfoque diario"),
        problem: bi(
          "A student who studies in short gaps needs one place to see today's three tasks. Paper gets lost and heavy apps need data they do not have.",
          "Un estudiante que estudia en ratos cortos necesita un lugar para ver las tres tareas de hoy. El papel se pierde y las apps pesadas consumen datos que no tiene.",
        ),
        objective: bi(
          "Build a single-page app that adds tasks, marks them done, and keeps them after a refresh. It must work on a 360 pixel screen and with a keyboard only.",
          "Crea una app de una sola página que agregue tareas, las marque como hechas y las conserve tras recargar. Debe funcionar en una pantalla de 360 píxeles y solo con teclado.",
        ),
        deliverable: bi(
          "An index.html file you can open offline, plus a public link if you choose to deploy it.",
          "Un archivo index.html que puedes abrir sin conexión, más un enlace público si decides publicarlo.",
        ),
        milestones: [
          {
            id: "web-m1",
            title: bi("Structure the page with semantic HTML", "Estructura la página con HTML semántico"),
            minutes: 40,
            skills: ["web-html"],
            building: bi(
              "The skeleton of the focus board: a heading, a form, and a list area.",
              "El esqueleto del tablero: un título, un formulario y un área de lista.",
            ),
            problem: bi(
              "You need a page a screen reader can navigate: one main heading, one form with a labelled input, and one list.",
              "Necesitas una página que un lector de pantalla pueda recorrer: un título principal, un formulario con entrada etiquetada y una lista.",
            ),
            activation: [
              bi("What is the difference between a div and a button?", "¿Cuál es la diferencia entre un div y un button?"),
              bi("How does a blind user know what an input field is for?", "¿Cómo sabe una persona ciega para qué sirve un campo de entrada?"),
            ],
            theory: [
              {
                heading: bi("Elements carry meaning", "Los elementos llevan significado"),
                body: bi(
                  "header, main, section and footer describe the role of a block. A screen reader can jump between them. A div says nothing, so use it only when no element fits.",
                  "header, main, section y footer describen el rol de un bloque. Un lector de pantalla puede saltar entre ellos. Un div no dice nada, así que úsalo solo cuando ningún elemento encaje.",
                ),
                example: "<main>\n  <h1>Today</h1>\n  <form>...</form>\n</main>",
              },
              {
                heading: bi("Labels are not decoration", "Las etiquetas no son decoración"),
                body: bi(
                  "Every input needs a label connected by for and id. A placeholder disappears when the person types and is not read reliably. aria-live tells a screen reader when the list changes.",
                  "Cada entrada necesita una etiqueta conectada con for e id. El placeholder desaparece al escribir y no se lee de forma fiable. aria-live avisa al lector de pantalla cuando cambia la lista.",
                ),
                example: '<label for="task">New task</label>\n<input id="task" name="task" required>',
              },
            ],
            guided: [
              bi("Add a header with an h1 and a short sentence about the app.", "Agrega un header con un h1 y una frase corta sobre la app."),
              bi("Add a form with a labelled text input and a submit button.", "Agrega un formulario con una entrada de texto etiquetada y un botón de envío."),
              bi("Add an empty ul with aria-live so future tasks are announced.", "Agrega un ul vacío con aria-live para que se anuncien las tareas futuras."),
            ],
            handsOn: {
              language: "html",
              instructions: bi(
                "Complete the page. Use header, main, form, label, input and ul. The preview shows exactly what a browser shows.",
                "Completa la página. Usa header, main, form, label, input y ul. La vista previa muestra exactamente lo que muestra un navegador.",
              ),
              starter:
                '<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>Focus board</title>\n</head>\n<body>\n  <!-- TODO: header with h1 -->\n  <!-- TODO: form with label, input and button -->\n  <!-- TODO: ul with aria-live -->\n</body>\n</html>\n',
              solution:
                '<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>Focus board</title>\n</head>\n<body>\n  <header>\n    <h1>Today</h1>\n    <p>Three tasks. No more.</p>\n  </header>\n  <main>\n    <form>\n      <label for="task">New task</label>\n      <input id="task" name="task" type="text" required>\n      <button type="submit">Add</button>\n    </form>\n    <ul id="tasks" aria-live="polite"></ul>\n  </main>\n</body>\n</html>',
              checks: [
                { id: "c1", label: bi("You used a header", "Usaste un header"), kind: "includes", value: "<header" },
                { id: "c2", label: bi("You used main", "Usaste main"), kind: "includes", value: "<main" },
                { id: "c3", label: bi("You used a form", "Usaste un formulario"), kind: "includes", value: "<form" },
                { id: "c4", label: bi("Your input has a label", "Tu entrada tiene una etiqueta"), kind: "includes", value: "<label" },
                { id: "c5", label: bi("You used aria-live", "Usaste aria-live"), kind: "includes", value: "aria-live" },
              ],
            },
            criteria: [
              bi("The page has exactly one h1.", "La página tiene exactamente un h1."),
              bi("The input can be reached with the Tab key.", "Se puede llegar a la entrada con la tecla Tab."),
            ],
            reflection: [
              bi("Which element did you replace with something more specific, and why?", "¿Qué elemento reemplazaste por uno más específico y por qué?"),
              bi("What would a screen reader say for your form?", "¿Qué diría un lector de pantalla para tu formulario?"),
            ],
            hints: [
              bi("Start with the page skeleton, then add one block at a time.", "Empieza con el esqueleto de la página y agrega un bloque a la vez."),
              bi("A label needs for, and the input needs the same id.", "Una etiqueta necesita for y la entrada necesita el mismo id."),
              bi("aria-live goes on the list, not on the form.", "aria-live va en la lista, no en el formulario."),
              bi('Add this list: <ul id="tasks" aria-live="polite"></ul>', 'Agrega esta lista: <ul id="tasks" aria-live="polite"></ul>'),
            ],
            offline: true,
          },
          {
            id: "web-m2",
            title: bi("Lay it out for a small screen", "Diséñalo para una pantalla pequeña"),
            minutes: 45,
            skills: ["web-css"],
            building: bi(
              "The visual layer: readable text, a comfortable tap target, and a layout that works at 360 pixels.",
              "La capa visual: texto legible, un área táctil cómoda y un diseño que funciona a 360 píxeles.",
            ),
            problem: bi(
              "On a small phone the button is too small to tap and the text is too tight to read. On a laptop the page is a thin column in the corner.",
              "En un teléfono pequeño el botón es muy pequeño para tocarlo y el texto está muy apretado. En un portátil la página es una columna delgada en la esquina.",
            ),
            activation: [
              bi("What is the smallest comfortable size for a tap target?", "¿Cuál es el tamaño mínimo cómodo para un área táctil?"),
              bi("How do you make one layout work on two very different screens?", "¿Cómo haces que un diseño funcione en dos pantallas muy distintas?"),
            ],
            theory: [
              {
                heading: bi("Flexbox for one dimension", "Flexbox para una dimensión"),
                body: bi(
                  "display: flex puts children in a row or column. gap adds space without margins. flex-wrap lets items move to the next line when space runs out.",
                  "display: flex pone los hijos en fila o columna. gap agrega espacio sin márgenes. flex-wrap permite que los elementos pasen a la línea siguiente cuando falta espacio.",
                ),
                example: "form { display: flex; flex-wrap: wrap; gap: 0.5rem; }",
              },
              {
                heading: bi("Mobile first with one breakpoint", "Móvil primero con un punto de quiebre"),
                body: bi(
                  "Write the small-screen styles first. Then use @media (min-width: 40rem) to add space for larger screens. Tap targets should be at least 44 by 44 pixels.",
                  "Escribe primero los estilos para pantalla pequeña. Luego usa @media (min-width: 40rem) para agregar espacio en pantallas grandes. Las áreas táctiles deben medir al menos 44 por 44 píxeles.",
                ),
                example: "button { min-height: 44px; }\n@media (min-width: 40rem) { main { max-width: 40rem; margin: 0 auto; } }",
              },
            ],
            guided: [
              bi("Add a style block and set a readable base font size and line height.", "Agrega un bloque style y define un tamaño de fuente y una altura de línea legibles."),
              bi("Make the form a flex row with gap and let it wrap.", "Haz del formulario una fila flex con gap y permite que se envuelva."),
              bi("Add one media query that centers the content on wide screens.", "Agrega una media query que centre el contenido en pantallas anchas."),
            ],
            handsOn: {
              language: "html",
              instructions: bi(
                "Add CSS to the page from milestone 1. Keep the semantic HTML. The checks look for flex, gap, a media query and a 44 pixel tap target.",
                "Agrega CSS a la página del hito 1. Conserva el HTML semántico. Las pruebas buscan flex, gap, una media query y un área táctil de 44 píxeles.",
              ),
              starter:
                '<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>Focus board</title>\n  <style>\n    /* TODO: base text, form layout, tap target, media query */\n  </style>\n</head>\n<body>\n  <header><h1>Today</h1></header>\n  <main>\n    <form>\n      <label for="task">New task</label>\n      <input id="task" name="task" required>\n      <button type="submit">Add</button>\n    </form>\n    <ul id="tasks" aria-live="polite"></ul>\n  </main>\n</body>\n</html>\n',
              solution:
                '<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>Focus board</title>\n  <style>\n    body { font-family: system-ui, sans-serif; font-size: 1rem; line-height: 1.6; margin: 1rem; }\n    form { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; }\n    input { min-height: 44px; flex: 1 1 12rem; font-size: 1rem; }\n    button { min-height: 44px; padding: 0 1rem; font-size: 1rem; }\n    @media (min-width: 40rem) { main { max-width: 40rem; margin: 0 auto; } }\n  </style>\n</head>\n<body>\n  <header><h1>Today</h1></header>\n  <main>\n    <form>\n      <label for="task">New task</label>\n      <input id="task" name="task" required>\n      <button type="submit">Add</button>\n    </form>\n    <ul id="tasks" aria-live="polite"></ul>\n  </main>\n</body>\n</html>',
              checks: [
                { id: "c1", label: bi("You used flex layout", "Usaste diseño flex"), kind: "includes", value: "display: flex" },
                { id: "c2", label: bi("You used gap", "Usaste gap"), kind: "includes", value: "gap:" },
                { id: "c3", label: bi("You added a media query", "Agregaste una media query"), kind: "includes", value: "@media" },
                { id: "c4", label: bi("Your tap target is at least 44px", "Tu área táctil mide al menos 44px"), kind: "includes", value: "44px" },
              ],
            },
            criteria: [
              bi("No horizontal scrolling at 360 pixels wide.", "Sin desplazamiento horizontal a 360 píxeles de ancho."),
              bi("The button is easy to tap with one thumb.", "El botón es fácil de tocar con un pulgar."),
            ],
            reflection: [
              bi("Which rule would you remove first if the page felt crowded?", "¿Qué regla quitarías primero si la página se viera saturada?"),
              bi("Why start with the small screen instead of the large one?", "¿Por qué empezar por la pantalla pequeña en lugar de la grande?"),
            ],
            hints: [
              bi("Write the small-screen rules first, then add one media query.", "Escribe primero las reglas para pantalla pequeña y luego agrega una media query."),
              bi("The form needs display: flex and gap.", "El formulario necesita display: flex y gap."),
              bi("min-height: 44px on the button and the input gives a comfortable target.", "min-height: 44px en el botón y la entrada da un área cómoda."),
              bi("Use this rule: @media (min-width: 40rem) { main { max-width: 40rem; margin: 0 auto; } }", "Usa esta regla: @media (min-width: 40rem) { main { max-width: 40rem; margin: 0 auto; } }"),
            ],
            offline: true,
          },
          {
            id: "web-m3",
            title: bi("Make it react with JavaScript", "Hazlo reaccionar con JavaScript"),
            minutes: 50,
            skills: ["web-dom"],
            building: bi(
              "The behaviour: typing a task and pressing Add puts it on the board.",
              "El comportamiento: escribir una tarea y pulsar Agregar la pone en el tablero.",
            ),
            problem: bi(
              "The form submits and the page reloads, so the task disappears. You need to stop the reload and add the task to the list.",
              "El formulario se envía y la página se recarga, así que la tarea desaparece. Necesitas detener la recarga y agregar la tarea a la lista.",
            ),
            activation: [
              bi("What happens by default when a form is submitted?", "¿Qué pasa por defecto cuando se envía un formulario?"),
              bi("Where should the list of tasks live: in the HTML or in a variable?", "¿Dónde debe vivir la lista de tareas: en el HTML o en una variable?"),
            ],
            theory: [
              {
                heading: bi("Keep state in one place", "Mantén el estado en un solo lugar"),
                body: bi(
                  "The array is the truth. The page is a picture of the array. When the array changes, you redraw. This rule prevents most bugs in small apps.",
                  "El arreglo es la verdad. La página es una imagen del arreglo. Cuando el arreglo cambia, vuelves a dibujar. Esta regla evita la mayoría de errores en apps pequeñas.",
                ),
                example: "let tasks = [];\nfunction addTask(title) { tasks.push({ title, done: false }); return tasks; }",
              },
              {
                heading: bi("Events and preventDefault", "Eventos y preventDefault"),
                body: bi(
                  "addEventListener connects a function to an event. event.preventDefault() stops the browser's default action, which for a form is a page reload.",
                  "addEventListener conecta una función a un evento. event.preventDefault() detiene la acción por defecto del navegador, que en un formulario es recargar la página.",
                ),
                example: 'form.addEventListener("submit", (event) => {\n  event.preventDefault();\n  addTask(input.value);\n});',
              },
            ],
            guided: [
              bi("Write addTask(tasks, title) that returns the array with one more task.", "Escribe addTask(tasks, title) que devuelva el arreglo con una tarea más."),
              bi("Write render(tasks) that clears the list and adds one li per task.", "Escribe render(tasks) que limpie la lista y agregue un li por tarea."),
              bi("Connect the form submit event, call preventDefault, then add and render.", "Conecta el evento submit del formulario, llama a preventDefault y luego agrega y dibuja."),
            ],
            handsOn: {
              language: "javascript",
              instructions: bi(
                "Complete addTask and render. The runner shows your console output. The checks look for push, a return value and the word task in your output.",
                "Completa addTask y render. El ejecutor muestra la salida de tu consola. Las pruebas buscan push, un valor de retorno y la palabra task en tu salida.",
              ),
              starter:
                'let tasks = [];\n\nfunction addTask(tasks, title) {\n  // TODO: add a task object and return the array\n}\n\nfunction render(tasks) {\n  // TODO: build the list items (you can return a string here)\n  return tasks.map((task) => task.title).join(", ");\n}\n\naddTask(tasks, "Read one page");\naddTask(tasks, "Write one function");\nconsole.log("tasks:", render(tasks));\n',
              solution:
                'let tasks = [];\n\nfunction addTask(tasks, title) {\n  tasks.push({ title: title, done: false });\n  return tasks;\n}\n\nfunction render(tasks) {\n  return tasks.map((task) => task.title).join(", ");\n}\n\naddTask(tasks, "Read one page");\naddTask(tasks, "Write one function");\nconsole.log("tasks:", render(tasks));',
              checks: [
                { id: "c1", label: bi("You used push", "Usaste push"), kind: "includes", value: "push(" },
                { id: "c2", label: bi("addTask returns the array", "addTask devuelve el arreglo"), kind: "includes", value: "return tasks" },
                { id: "c3", label: bi("Your output shows the tasks", "Tu salida muestra las tareas"), kind: "output_includes", value: "tasks:" },
                { id: "c4", label: bi("No TODO comments left", "No quedan comentarios TODO"), kind: "not_includes", value: "TODO" },
              ],
            },
            criteria: [
              bi("Two tasks added means two items in the list.", "Dos tareas agregadas significan dos elementos en la lista."),
              bi("The page does not reload when you press Add.", "La página no se recarga al pulsar Agregar."),
            ],
            reflection: [
              bi("Why is the array the source of truth instead of the HTML?", "¿Por qué el arreglo es la fuente de verdad en lugar del HTML?"),
              bi("What breaks if you forget preventDefault?", "¿Qué falla si olvidas preventDefault?"),
            ],
            hints: [
              bi("A task is an object with a title and a done flag.", "Una tarea es un objeto con un título y una marca done."),
              bi("push adds one item to the end of an array.", "push agrega un elemento al final de un arreglo."),
              bi("Return the array so the caller can render it.", "Devuelve el arreglo para que quien llama pueda dibujarlo."),
              bi("Use this code: tasks.push({ title: title, done: false }); return tasks;", "Usa este código: tasks.push({ title: title, done: false }); return tasks;"),
            ],
            offline: true,
          },
          {
            id: "web-m4",
            title: bi("Remember tasks after a refresh", "Recuerda las tareas tras recargar"),
            minutes: 45,
            skills: ["web-state", "web-dom"],
            building: bi(
              "Persistence: your board still has your tasks when you close the browser.",
              "Persistencia: tu tablero conserva tus tareas cuando cierras el navegador.",
            ),
            problem: bi(
              "Every refresh empties the board. You need to save the array as text and read it back, and a damaged saved value must not break the app.",
              "Cada recarga vacía el tablero. Necesitas guardar el arreglo como texto y leerlo de nuevo, y un valor guardado dañado no debe romper la app.",
            ),
            activation: [
              bi("What kind of value can a browser store: objects or text?", "¿Qué tipo de valor puede guardar un navegador: objetos o texto?"),
              bi("What should happen if the saved text is not valid JSON?", "¿Qué debe pasar si el texto guardado no es JSON válido?"),
            ],
            theory: [
              {
                heading: bi("Storage keeps strings", "El almacenamiento guarda cadenas"),
                body: bi(
                  "localStorage stores text only. JSON.stringify turns an array into text and JSON.parse turns it back. Wrap parse in try/catch because old or damaged data throws.",
                  "localStorage solo guarda texto. JSON.stringify convierte un arreglo en texto y JSON.parse lo devuelve. Envuelve parse en try/catch porque los datos viejos o dañados lanzan un error.",
                ),
                example: 'localStorage.setItem("tasks", JSON.stringify(tasks));\nconst saved = JSON.parse(localStorage.getItem("tasks") || "[]");',
              },
              {
                heading: bi("A storage function you can test", "Una función de almacenamiento que puedes probar"),
                body: bi(
                  "Pass the storage object as a parameter instead of reaching for localStorage inside the function. Then you can test it with a plain object, which is exactly what the runner does.",
                  "Pasa el objeto de almacenamiento como parámetro en lugar de usar localStorage dentro de la función. Así puedes probarla con un objeto simple, que es lo que hace el ejecutor.",
                ),
                example: 'function saveTasks(storage, tasks) {\n  storage.setItem("tasks", JSON.stringify(tasks));\n}',
              },
            ],
            guided: [
              bi("Write saveTasks(storage, tasks) using JSON.stringify.", "Escribe saveTasks(storage, tasks) usando JSON.stringify."),
              bi("Write loadTasks(storage) that returns [] when the value is missing or broken.", "Escribe loadTasks(storage) que devuelva [] cuando el valor falta o está dañado."),
              bi("Test with a fake storage object and print the count after a reload.", "Prueba con un objeto de almacenamiento falso e imprime la cantidad tras recargar."),
            ],
            handsOn: {
              language: "javascript",
              instructions: bi(
                "Complete saveTasks and loadTasks. The runner gives you a fake storage object, so no browser storage is needed.",
                "Completa saveTasks y loadTasks. El ejecutor te da un objeto de almacenamiento falso, así que no necesitas el almacenamiento del navegador.",
              ),
              starter:
                'function saveTasks(storage, tasks) {\n  // TODO: store the tasks as text\n}\n\nfunction loadTasks(storage) {\n  // TODO: read the text and return an array, or [] if it is broken\n}\n\nconst fakeStorage = {\n  data: {},\n  setItem(key, value) { this.data[key] = value; },\n  getItem(key) { return this.data[key] ?? null; },\n};\n\nsaveTasks(fakeStorage, [{ title: "Read", done: false }, { title: "Write", done: true }]);\nconsole.log("saved tasks:", loadTasks(fakeStorage).length);\n',
              solution:
                'function saveTasks(storage, tasks) {\n  storage.setItem("tasks", JSON.stringify(tasks));\n}\n\nfunction loadTasks(storage) {\n  try {\n    const raw = storage.getItem("tasks");\n    if (!raw) return [];\n    const parsed = JSON.parse(raw);\n    return Array.isArray(parsed) ? parsed : [];\n  } catch (error) {\n    return [];\n  }\n}\n\nconst fakeStorage = {\n  data: {},\n  setItem(key, value) { this.data[key] = value; },\n  getItem(key) { return this.data[key] ?? null; },\n};\n\nsaveTasks(fakeStorage, [{ title: "Read", done: false }, { title: "Write", done: true }]);\nconsole.log("saved tasks:", loadTasks(fakeStorage).length);',
              checks: [
                { id: "c1", label: bi("You used JSON.stringify", "Usaste JSON.stringify"), kind: "includes", value: "JSON.stringify" },
                { id: "c2", label: bi("You used JSON.parse", "Usaste JSON.parse"), kind: "includes", value: "JSON.parse" },
                { id: "c3", label: bi("You handled a broken value", "Manejaste un valor dañado"), kind: "includes", value: "catch" },
                { id: "c4", label: bi("Your output shows 2 saved tasks", "Tu salida muestra 2 tareas guardadas"), kind: "output_includes", value: "saved tasks: 2" },
              ],
            },
            criteria: [
              bi("Tasks survive a refresh.", "Las tareas sobreviven a una recarga."),
              bi("A broken saved value returns an empty list, not an error.", "Un valor guardado dañado devuelve una lista vacía, no un error."),
            ],
            reflection: [
              bi("Why does localStorage need JSON at all?", "¿Por qué localStorage necesita JSON?"),
              bi("What is the next feature a real user would ask for?", "¿Cuál es la siguiente función que pediría un usuario real?"),
            ],
            hints: [
              bi("Storage only accepts text, so convert the array first.", "El almacenamiento solo acepta texto, así que convierte el arreglo primero."),
              bi("JSON.stringify writes, JSON.parse reads.", "JSON.stringify escribe, JSON.parse lee."),
              bi("Wrap JSON.parse in try/catch and return [] on error.", "Envuelve JSON.parse en try/catch y devuelve [] en caso de error."),
              bi('storage.setItem("tasks", JSON.stringify(tasks)) and JSON.parse(storage.getItem("tasks") || "[]")', 'storage.setItem("tasks", JSON.stringify(tasks)) y JSON.parse(storage.getItem("tasks") || "[]")'),
            ],
            offline: true,
          },
        ],
      },
    },
  ],
};
