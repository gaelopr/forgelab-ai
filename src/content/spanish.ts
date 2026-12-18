import type { LearningPath } from "./types";

export const spanishPath: LearningPath = {
  id: "spanish-for-work",
  title: { en: "Spanish for work and daily life", es: "Español para el trabajo y la vida diaria" },
  tagline: {
    en: "Practise greetings, introductions and polite questions in Spanish for real jobs.",
    es: "Practica saludos, presentaciones y preguntas amables en español para trabajos reales.",
  },
  domain: "languages",
  level: { en: "Beginner", es: "Principiante" },
  hours: 3,
  skills: [
    {
      id: "spa-greet",
      label: { en: "Greet and introduce yourself in Spanish", es: "Saludar y presentarte en español" },
      why: {
        en: "A short greeting and a clear introduction open the door at a new job.",
        es: "Un saludo corto y una presentación clara abren la puerta en un trabajo nuevo.",
      },
    },
    {
      id: "spa-ask",
      label: { en: "Ask for help in Spanish", es: "Pedir ayuda en español" },
      why: {
        en: "Polite questions help you find things and understand tasks at work.",
        es: "Las preguntas amables te ayudan a encontrar cosas y entender tareas en el trabajo.",
      },
    },
    {
      id: "spa-read",
      label: { en: "Read a short notice in Spanish", es: "Leer un aviso corto en español" },
      why: {
        en: "Short notices at work and in public places are often in Spanish.",
        es: "Los avisos cortos en el trabajo y en lugares públicos suelen estar en español.",
      },
    },
  ],
  stages: [
    {
      id: "spa-stage-1",
      title: { en: "Speak up in Spanish", es: "Comunícate en español" },
      summary: {
        en: "Build short messages you can say and write on your first day.",
        es: "Construye mensajes cortos que puedes decir y escribir el primer día.",
      },
      project: {
        id: "spanish-work-pack",
        title: { en: "Spanish at work starter pack", es: "Paquete de español para el trabajo" },
        problem: {
          en: "You start a job where coworkers speak Spanish, and you want to join in.",
          es: "Empiezas un trabajo donde tus compañeros hablan español y quieres participar.",
        },
        objective: {
          en: "Introduce yourself and ask three polite questions in Spanish.",
          es: "Preséntate y haz tres preguntas amables en español.",
        },
        deliverable: {
          en: "Two short texts in Spanish: an introduction and three questions.",
          es: "Dos textos cortos en español: una presentación y tres preguntas.",
        },
        milestones: [
          {
            id: "spa-m1",
            title: { en: "Greet someone and introduce yourself in Spanish", es: "Saluda y preséntate en español" },
            minutes: 20,
            skills: ["spa-greet", "spa-read"],
            building: {
              en: "Write three short sentences to greet a coworker and say what you can do.",
              es: "Escribe tres oraciones cortas para saludar a un compañero y decir qué puedes hacer.",
            },
            problem: {
              en: "You arrive at a new job and a coworker speaks Spanish. How do you introduce yourself?",
              es: "Llegas a un trabajo nuevo y un compañero habla español. ¿Cómo te presentas?",
            },
            activation: [
              { en: "What words do you already know in Spanish?", es: "¿Qué palabras ya conoces en español?" },
              { en: "What do you want a coworker to know about you?", es: "¿Qué quieres que un compañero sepa de ti?" },
            ],
            theory: [
              {
                heading: { en: "Three pieces: greet, name, skill", es: "Tres partes: saludo, nombre, habilidad" },
                body: {
                  en: "A simple introduction in Spanish has three parts. Greet the person with 'Hola' or 'Buenos días'. Then say 'Me llamo' and your name, and 'Soy de' and your town or country. Last, say 'Puedo' and one thing you can do. Short sentences are enough.",
                  es: "Una presentación sencilla en español tiene tres partes. Saluda con «Hola» o «Buenos días». Luego di «Me llamo» y tu nombre, y «Soy de» y tu ciudad o país. Al final di «Puedo» y una cosa que sabes hacer. Las oraciones cortas son suficientes.",
                },
                example: "Hola, buenos días. Me llamo Sam. Soy de Guatemala.\nPuedo cocinar y trabajar en equipo.",
              },
            ],
            guided: [
              { en: "Start with a greeting: 'Hola' or 'Buenos días'.", es: "Empieza con un saludo: «Hola» o «Buenos días»." },
              { en: "Say your name with 'Me llamo'.", es: "Di tu nombre con «Me llamo»." },
              { en: "Say where you are from with 'Soy de'.", es: "Di de dónde eres con «Soy de»." },
              { en: "Say one thing you can do with 'Puedo'.", es: "Di una cosa que puedes hacer con «Puedo»." },
            ],
            handsOn: {
              language: "writing",
              instructions: {
                en: "Write your introduction in Spanish. Use at least 18 words and include a greeting, your name and one skill.",
                es: "Escribe tu presentación en español. Usa al menos 18 palabras e incluye un saludo, tu nombre y una habilidad.",
              },
              starter: "Hola / Hello:\nMe llamo / My name is:\nSoy de / I am from:\nPuedo / I can:",
              solution: "Hola, buenos días. Me llamo Ana. Soy de una ciudad pequeña. Puedo cocinar y trabajar en equipo. Gracias.",
              checks: [
                { id: "spa-m1-a", label: { en: "You wrote at least 18 words", es: "Escribiste al menos 18 palabras" }, kind: "min_words", value: "18" },
                { id: "spa-m1-b", label: { en: "You greeted the person", es: "Saludaste a la persona" }, kind: "regex", value: "[Hh]ola|[Bb]uenos|[Bb]uenas" },
                { id: "spa-m1-c", label: { en: "You said your name", es: "Dijiste tu nombre" }, kind: "regex", value: "[Mm]e llamo|[Mm]i nombre es" },
                { id: "spa-m1-d", label: { en: "You said something you can do", es: "Dijiste algo que puedes hacer" }, kind: "regex", value: "[Pp]uedo|[Ss]é " },
              ],
            },
            criteria: [
              { en: "The introduction has a greeting, a name and one skill.", es: "La presentación tiene un saludo, un nombre y una habilidad." },
              { en: "The sentences are short and easy to say aloud.", es: "Las oraciones son cortas y fáciles de decir en voz alta." },
            ],
            reflection: [
              { en: "Which Spanish word was new for you?", es: "¿Qué palabra en español fue nueva para ti?" },
              { en: "Where could you say this introduction in real life?", es: "¿Dónde podrías decir esta presentación en la vida real?" },
            ],
            hints: [
              { en: "Use the example as a model and change the details.", es: "Usa el ejemplo como modelo y cambia los detalles." },
              { en: "Say the sentences aloud once to check them.", es: "Di las oraciones en voz alta una vez para revisarlas." },
              { en: "You can add 'Gracias' at the end.", es: "Puedes añadir «Gracias» al final." },
              { en: "Keep each sentence to one idea.", es: "Mantén una idea por oración." },
            ],
            offline: true,
          },
          {
            id: "spa-m2",
            title: { en: "Ask for help at work in Spanish", es: "Pide ayuda en el trabajo en español" },
            minutes: 20,
            skills: ["spa-ask", "spa-read"],
            building: {
              en: "Write three polite questions to ask for help or directions at work.",
              es: "Escribe tres preguntas amables para pedir ayuda o indicaciones en el trabajo.",
            },
            problem: {
              en: "You need to find a room or understand a task, but you are not sure how to ask.",
              es: "Necesitas encontrar un cuarto o entender una tarea, pero no sabes cómo preguntar.",
            },
            activation: [
              { en: "When do you need to ask for help at work?", es: "¿Cuándo necesitas pedir ayuda en el trabajo?" },
              { en: "How do you ask politely in your first language?", es: "¿Cómo preguntas con amabilidad en tu primer idioma?" },
            ],
            theory: [
              {
                heading: { en: "Start with a polite phrase", es: "Empieza con una frase amable" },
                body: {
                  en: "In Spanish, a polite question often starts with 'Disculpe' (excuse me) or 'Perdón'. Then ask your question: '¿Dónde está...?' to find a place, '¿Puede ayudarme?' to ask for help, or '¿A qué hora...?' to ask about time. Add 'por favor' and say 'gracias' at the end. Keep your voice calm and use a question mark at the start and end.",
                  es: "En español, una pregunta amable suele empezar con «Disculpe» o «Perdón». Luego haz tu pregunta: «¿Dónde está...?» para encontrar un lugar, «¿Puede ayudarme?» para pedir ayuda o «¿A qué hora...?» para preguntar la hora. Añade «por favor» y di «gracias» al final. Habla con calma y usa signos de interrogación al inicio y al final.",
                },
                example: "Disculpe, ¿dónde está el baño? Gracias.\nPerdón, ¿puede ayudarme, por favor?\n¿A qué hora empieza el turno?",
              },
            ],
            guided: [
              { en: "Write one question to find a place with '¿Dónde está...?'", es: "Escribe una pregunta para encontrar un lugar con «¿Dónde está...?»" },
              { en: "Write one question to ask for help with '¿Puede ayudarme?'", es: "Escribe una pregunta para pedir ayuda con «¿Puede ayudarme?»" },
              { en: "Write one question about time with '¿A qué hora...?'", es: "Escribe una pregunta sobre la hora con «¿A qué hora...?»" },
              { en: "Add 'por favor' or 'gracias' to each question.", es: "Añade «por favor» o «gracias» a cada pregunta." },
            ],
            handsOn: {
              language: "writing",
              instructions: {
                en: "Write three polite questions in Spanish. Use at least 20 words and question marks. Include 'por favor' or 'gracias'.",
                es: "Escribe tres preguntas amables en español. Usa al menos 20 palabras y signos de interrogación. Incluye «por favor» o «gracias».",
              },
              starter: "1. Disculpe, ¿dónde está ...? / Excuse me, where is ...?\n2. Perdón, ¿puede ayudarme ...? / Sorry, can you help me ...?\n3. ¿A qué hora ...? / At what time ...?",
              solution: "1. Disculpe, ¿dónde está el baño, por favor?\n2. Perdón, ¿puede ayudarme con esta caja, por favor?\n3. ¿A qué hora empieza el turno? Gracias.",
              checks: [
                { id: "spa-m2-a", label: { en: "You wrote at least 20 words", es: "Escribiste al menos 20 palabras" }, kind: "min_words", value: "20" },
                { id: "spa-m2-b", label: { en: "You used question marks", es: "Usaste signos de interrogación" }, kind: "regex", value: "¿|\\?" },
                { id: "spa-m2-c", label: { en: "You used a polite phrase", es: "Usaste una frase amable" }, kind: "regex", value: "[Pp]or favor|[Gg]racias|[Dd]isculpe|[Pp]erdón|[Pp]erdon" },
                { id: "spa-m2-d", label: { en: "You asked for help or a place", es: "Pediste ayuda o un lugar" }, kind: "regex", value: "[Pp]uede ayudarme|[Dd]ónde está|[Dd]onde esta|A qué hora|a qué hora" },
              ],
            },
            criteria: [
              { en: "There are three different questions.", es: "Hay tres preguntas diferentes." },
              { en: "Each question sounds polite and calm.", es: "Cada pregunta suena amable y tranquila." },
            ],
            reflection: [
              { en: "What polite phrase will you use most?", es: "¿Qué frase amable usarás más?" },
              { en: "How does asking politely change the answer you get?", es: "¿Cómo cambia la respuesta cuando preguntas con amabilidad?" },
            ],
            hints: [
              { en: "Use the question marks at both ends: ¿...?", es: "Usa signos de interrogación al inicio y al final: ¿...?" },
              { en: "'Por favor' goes at the end or after the greeting.", es: "«Por favor» va al final o después del saludo." },
              { en: "Copy one question from the example, then change the place.", es: "Copia una pregunta del ejemplo y cambia el lugar." },
              { en: "Read each question aloud to check it sounds polite.", es: "Lee cada pregunta en voz alta para revisar que suene amable." },
            ],
            offline: true,
          },
        ],
      },
    },
  ],
};
