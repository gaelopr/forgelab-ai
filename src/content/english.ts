import type { LearningPath } from "./types";

export const englishPath: LearningPath = {
  id: "english-for-work",
  title: { en: "English for work and daily life", es: "Inglés para el trabajo y la vida diaria" },
  tagline: {
    en: "Practise reading, writing and clear messages for real jobs.",
    es: "Practica lectura, escritura y mensajes claros para trabajos reales.",
  },
  domain: "english",
  level: { en: "Beginner", es: "Principiante" },
  hours: 3,
  skills: [
    {
      id: "eng-email",
      label: { en: "Write a short work email", es: "Escribir un correo de trabajo corto" },
      why: { en: "A clear email helps you ask for a job, a shift change or more information.", es: "Un correo claro te ayuda a pedir trabajo, cambiar un turno o pedir información." },
    },
    {
      id: "eng-intro",
      label: { en: "Introduce yourself clearly", es: "Presentarte con claridad" },
      why: { en: "A short introduction helps people understand what you can do.", es: "Una presentación corta ayuda a que otros entiendan lo que puedes hacer." },
    },
    {
      id: "eng-read",
      label: { en: "Understand a short notice", es: "Entender un aviso corto" },
      why: { en: "Notices at work and in public places often use short, direct English.", es: "Los avisos en el trabajo y en lugares públicos usan inglés corto y directo." },
    },
  ],
  stages: [
    {
      id: "eng-stage-1",
      title: { en: "Speak up at work", es: "Comunícate en el trabajo" },
      summary: { en: "Practise short messages you can use today.", es: "Practica mensajes cortos que puedes usar hoy." },
      project: {
        id: "english-work-pack",
        title: { en: "English at work starter pack", es: "Paquete de inglés para el trabajo" },
        problem: {
          en: "You see a job or a shift notice in English, but you are not sure how to reply.",
          es: "Ves un trabajo o un aviso de turno en inglés, pero no estás seguro de cómo responder.",
        },
        objective: {
          en: "Write a clear email and a short personal introduction in English.",
          es: "Escribe un correo claro y una presentación personal corta en inglés.",
        },
        deliverable: {
          en: "Two short texts in English: a work email and an introduction.",
          es: "Dos textos cortos en inglés: un correo de trabajo y una presentación.",
        },
        milestones: [
          {
            id: "eng-m1",
            title: { en: "Write a clear short email", es: "Escribe un correo corto y claro" },
            minutes: 20,
            skills: ["eng-email", "eng-read"],
            building: { en: "Write a short email with a subject, reason and clear question.", es: "Escribe un correo corto con asunto, motivo y una pregunta clara." },
            problem: {
              en: "You want to apply for a job, but you do not know how to write the email. What should it include?",
              es: "Quieres postular a un trabajo, pero no sabes cómo escribir el correo. ¿Qué debe incluir?",
            },
            activation: [
              { en: "Have you ever sent or read a work email?", es: "¿Alguna vez has enviado o leído un correo de trabajo?" },
              { en: "What do you want the reader to do?", es: "¿Qué quieres que haga la persona que lee?" },
            ],
            theory: [
              {
                heading: { en: "Five parts of a short email", es: "Cinco partes de un correo corto" },
                body: {
                  en: "A short work email has five parts: a subject, a greeting, your reason, one clear question, and a closing with your name. Use short sentences. You do not need big words to sound professional.",
                  es: "Un correo de trabajo corto tiene cinco partes: asunto, saludo, tu motivo, una pregunta clara y un cierre con tu nombre. Usa oraciones cortas. No necesitas palabras difíciles para sonar profesional.",
                },
                example: "Subject: Application for cleaner job\nDear Ms. Lopez,\nI am writing about the cleaner job.\nIs the morning shift still open?\nThank you,\nAna",
              },
            ],
            guided: [
              { en: "Write a subject with the job or topic.", es: "Escribe un asunto con el trabajo o el tema." },
              { en: "Start with 'Dear' and the person's name.", es: "Empieza con 'Dear' y el nombre de la persona." },
              { en: "Say why you are writing in one sentence.", es: "Di por qué escribes en una oración." },
              { en: "Ask one clear question and close with your name.", es: "Haz una pregunta clara y cierra con tu nombre." },
            ],
            handsOn: {
              language: "writing",
              instructions: {
                en: "Write your own short email in English using the five parts. Use at least 25 words.",
                es: "Escribe tu propio correo corto en inglés con las cinco partes. Usa al menos 25 palabras.",
              },
              starter: "Subject / Asunto:\n\nDear / Estimado:\n\nI am writing about / Escribo sobre:\n\nQuestion / Pregunta:\n\nThank you / Gracias,\nYour name / Tu nombre:",
              solution: "Subject: Question about the shop assistant job\nDear Mr. Garcia,\nI am writing about the shop assistant job.\nI can work on weekends. Is the job still open?\nThank you,\nLuis",
              checks: [
                { id: "eng-m1-a", label: { en: "You included a subject", es: "Incluiste un asunto" }, kind: "regex", value: "[Ss]ubject|[Aa]sunto" },
                { id: "eng-m1-b", label: { en: "You wrote at least 25 words", es: "Escribiste al menos 25 palabras" }, kind: "min_words", value: "25" },
                { id: "eng-m1-c", label: { en: "You included a greeting and closing", es: "Incluiste saludo y cierre" }, kind: "regex", value: "[Dd]ear|[Hh]ello|[Gg]racias|[Tt]hank" },
              ],
            },
            criteria: [
              { en: "The email has one clear question.", es: "El correo tiene una pregunta clara." },
              { en: "The sentences are short and easy to read.", es: "Las oraciones son cortas y fáciles de leer." },
            ],
            reflection: [
              { en: "What part of the email was hardest to write?", es: "¿Qué parte del correo te costó más escribir?" },
              { en: "Where could you use this email in real life?", es: "¿Dónde podrías usar este correo en la vida real?" },
            ],
            hints: [
              { en: "Keep it short. Five parts are enough.", es: "Mantenlo corto. Cinco partes son suficientes." },
              { en: "Use the example as a model, then change the details.", es: "Usa el ejemplo como modelo y cambia los detalles." },
              { en: "Check that your question has a question mark.", es: "Revisa que tu pregunta tenga signo de interrogación." },
              { en: "Read your email aloud once before you finish.", es: "Lee tu correo en voz alta una vez antes de terminar." },
            ],
            offline: true,
          },
          {
            id: "eng-m2",
            title: { en: "Introduce yourself at work", es: "Preséntate en el trabajo" },
            minutes: 20,
            skills: ["eng-intro", "eng-read"],
            building: { en: "Write a short introduction about your skills and goals.", es: "Escribe una presentación corta sobre tus habilidades y metas." },
            problem: {
              en: "A new team asks you to introduce yourself in English. What do you say?",
              es: "Un equipo nuevo te pide presentarte en inglés. ¿Qué dices?",
            },
            activation: [
              { en: "What are two things you are good at?", es: "¿Cuáles son dos cosas que haces bien?" },
              { en: "What kind of work do you want?", es: "¿Qué tipo de trabajo quieres?" },
            ],
            theory: [
              {
                heading: { en: "Three short paragraphs", es: "Tres párrafos cortos" },
                body: {
                  en: "A good introduction has three parts. First say your name and where you live. Next say what you can do and show one example. Last say what you want to learn or the kind of work you want.",
                  es: "Una buena presentación tiene tres partes. Primero di tu nombre y dónde vives. Luego di lo que puedes hacer y da un ejemplo. Al final di lo que quieres aprender o el tipo de trabajo que buscas.",
                },
                example: "My name is Maya. I live in a small town.\nI help in my family shop, so I know how to serve customers.\nI want to learn English for customer service work.",
              },
            ],
            guided: [
              { en: "Write one sentence about your name and town.", es: "Escribe una oración sobre tu nombre y tu ciudad." },
              { en: "Write one sentence about something you can do.", es: "Escribe una oración sobre algo que puedes hacer." },
              { en: "Write one sentence about your goal.", es: "Escribe una oración sobre tu meta." },
            ],
            handsOn: {
              language: "writing",
              instructions: {
                en: "Write your introduction in three short paragraphs in English. Use at least 35 words.",
                es: "Escribe tu presentación en tres párrafos cortos en inglés. Usa al menos 35 palabras.",
              },
              starter: "My name is / Mi nombre es:\n\nI can / Puedo:\n\nI want to learn / Quiero aprender:",
              solution: "My name is Sam. I live in a rural town.\nI can fix bicycles and I helped my uncle in his shop.\nI want to learn English to get a job at a hotel. I am ready to learn fast and work with a team.",
              checks: [
                { id: "eng-m2-a", label: { en: "You wrote at least 35 words", es: "Escribiste al menos 35 palabras" }, kind: "min_words", value: "35" },
                { id: "eng-m2-b", label: { en: "You described something you can do", es: "Describiste algo que puedes hacer" }, kind: "regex", value: "[Cc]an|[Kk]now how|know how" },
              ],
            },
            criteria: [
              { en: "There are three short paragraphs.", es: "Hay tres párrafos cortos." },
              { en: "A reader can understand your skill and goal.", es: "Un lector puede entender tu habilidad y tu meta." },
            ],
            reflection: [
              { en: "What did you learn about presenting yourself?", es: "¿Qué aprendiste sobre presentarte?" },
              { en: "What new English words will you use again?", es: "¿Qué palabras nuevas en inglés usarás otra vez?" },
            ],
            hints: [
              { en: "Use simple sentences. Subject plus verb plus object.", es: "Usa oraciones simples. Sujeto más verbo más objeto." },
              { en: "Your skill does not need to be technical.", es: "Tu habilidad no necesita ser técnica." },
              { en: "Connect your skill to your goal.", es: "Conecta tu habilidad con tu meta." },
              { en: "Compare your text with the example.", es: "Compara tu texto con el ejemplo." },
            ],
            offline: true,
          },
        ],
      },
    },
  ],
};
