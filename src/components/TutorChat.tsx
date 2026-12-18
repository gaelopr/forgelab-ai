"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bug,
  Compass,
  HelpCircle,
  Lightbulb,
  MessageCircle,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import { t, type Lang } from "@/lib/i18n";

type TeachingMode = "explain" | "socratic" | "practice" | "debug" | "mentor";
type ExplainVariant =
  | "simpler"
  | "real_world"
  | "diagram"
  | "smaller_steps"
  | "practice_question"
  | "why_matters";
type ExplainStyle = "simple" | "detailed" | "visual" | "analogy" | "step" | "example";

interface Message {
  role: "user" | "tutor";
  text: string;
  mode?: string | null;
}

export interface TutorContext {
  id: string;
  title: string;
  problem: string;
  concepts: string[];
  hints: number;
  pathTitle: string;
}

export interface ContextFacts {
  goal: string;
  language: string;
  time: string;
  connectivity: string;
  style: string;
  path: string;
  milestone: string;
  known: string[];
  reinforce: string[];
  projects: string[];
}

const STYLES: { id: ExplainStyle; en: string; es: string }[] = [
  { id: "simple", en: "Simple", es: "Simple" },
  { id: "detailed", en: "Detailed", es: "Detallada" },
  { id: "visual", en: "Visual", es: "Visual" },
  { id: "analogy", en: "Analogy", es: "Analogía" },
  { id: "step", en: "Step by step", es: "Paso a paso" },
  { id: "example", en: "Example", es: "Ejemplo" },
];

const MODE_META: Record<
  TeachingMode,
  { en: string; es: string; den: string; des: string; icon: typeof Lightbulb }
> = {
  explain: {
    en: "Explain",
    es: "Explicar",
    den: "Clear explanation with an analogy and an example.",
    des: "Explicación clara con una analogía y un ejemplo.",
    icon: Lightbulb,
  },
  socratic: {
    en: "Socratic",
    es: "Socrático",
    den: "Guiding questions instead of the answer straight away.",
    des: "Preguntas guía en lugar de la respuesta inmediata.",
    icon: HelpCircle,
  },
  practice: {
    en: "Practice",
    es: "Práctica",
    den: "Short exercises that adapt to what you show.",
    des: "Ejercicios cortos que se adaptan a lo que demuestras.",
    icon: MessageCircle,
  },
  debug: {
    en: "Debug",
    es: "Depurar",
    den: "Find the mistake and understand the reasoning behind it.",
    des: "Encuentra el error y entiende el razonamiento detrás.",
    icon: Bug,
  },
  mentor: {
    en: "Project mentor",
    es: "Mentor de proyecto",
    den: "Plan the next project step, materials and evidence.",
    des: "Planifica el siguiente paso, materiales y evidencia.",
    icon: Compass,
  },
};

const VARIANT_META: Record<ExplainVariant, { en: string; es: string; promptEn: string; promptEs: string }> = {
  simpler: {
    en: "More simply",
    es: "Más fácil",
    promptEn: "Explain this more simply, with very short sentences.",
    promptEs: "Explícamelo más fácil, con oraciones muy cortas.",
  },
  real_world: {
    en: "Real-world example",
    es: "Ejemplo real",
    promptEn: "Give me a real-world example of this idea.",
    promptEs: "Dame un ejemplo real de esta idea.",
  },
  diagram: {
    en: "Show a diagram",
    es: "Mostrar diagrama",
    promptEn: "Show me a diagram that explains how this works.",
    promptEs: "Muéstrame un diagrama que explique cómo funciona.",
  },
  smaller_steps: {
    en: "Smaller steps",
    es: "Pasos más pequeños",
    promptEn: "Break this into smaller steps I can follow.",
    promptEs: "Divide esto en pasos más pequeños que pueda seguir.",
  },
  practice_question: {
    en: "Practice question",
    es: "Pregunta de práctica",
    promptEn: "Give me one practice question for this idea.",
    promptEs: "Dame una pregunta de práctica para esta idea.",
  },
  why_matters: {
    en: "Why it matters",
    es: "Por qué importa",
    promptEn: "Explain why this matters for my goal.",
    promptEs: "Explica por qué esto importa para mi meta.",
  },
};

export function TutorChat({
  lang,
  contexts,
  initialMilestone,
  initialMode,
  initialExplain,
  initialStyle,
  initialHistory,
  contextFacts,
  aiConfigured,
}: {
  lang: Lang;
  contexts: TutorContext[];
  initialMilestone: string;
  initialMode: TeachingMode;
  initialExplain: ExplainVariant | null;
  initialStyle: ExplainStyle;
  initialHistory: Message[];
  contextFacts: ContextFacts;
  aiConfigured: boolean;
}) {
  const es = lang === "es";
  const [messages, setMessages] = useState<Message[]>(initialHistory);
  const [milestoneId, setMilestoneId] = useState(initialMilestone || contexts[0]?.id || "");
  const [teachingMode, setTeachingMode] = useState<TeachingMode>(initialMode);
  const [style, setStyle] = useState<ExplainStyle>(initialStyle);
  const [hintLevel, setHintLevel] = useState(1);
  const [explainVariant, setExplainVariant] = useState<ExplainVariant | null>(initialExplain);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorAction, setErrorAction] = useState<"retry" | "rate" | "config" | null>(null);
  const [lastPayload, setLastPayload] = useState<Record<string, unknown> | null>(null);
  const [clearing, setClearing] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const context = contexts.find((item) => item.id === milestoneId);

  useEffect(() => {
    if (initialExplain) {
      inputRef.current?.focus();
    }
  }, [initialExplain]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, pending]);

  const modes = (Object.keys(MODE_META) as TeachingMode[]).map((id) => ({
    id,
    label: MODE_META[id][lang],
    description: MODE_META[id][lang === "es" ? "des" : "den"],
    icon: MODE_META[id].icon,
  }));
  const currentMode = modes.find((item) => item.id === teachingMode) ?? modes[0];

  const suggestions: Record<TeachingMode, string[]> = {
    explain: es
      ? ["Explícame esto con palabras sencillas", "¿Por qué funciona?", "Dame un ejemplo cotidiano"]
      : ["Explain this in simple words", "Why does this work?", "Give me an everyday example"],
    socratic: es
      ? ["Ayúdame a pensar este problema", "¿Qué debería revisar primero?", "Hazme una pregunta guía"]
      : ["Help me think through this problem", "What should I check first?", "Ask me a guiding question"],
    practice: es
      ? ["Dame un ejercicio corto", "Revisa mi respuesta", "Dame una práctica más difícil"]
      : ["Give me a short exercise", "Check my answer", "Give me a harder practice task"],
    debug: es
      ? ["Creo que mi respuesta está mal", "Ayúdame a encontrar el error", "¿Qué debo comprobar primero?"]
      : ["I think my answer is wrong", "Help me find my mistake", "What should I check first?"],
    mentor: es
      ? ["¿Cuál es mi siguiente paso?", "¿Qué materiales necesito?", "Revisa mi avance del proyecto"]
      : ["What is my next step?", "What materials do I need?", "Review my project progress"],
  };

  async function request(payload: Record<string, unknown>) {
    setPending(true);
    setError(null);
    setErrorAction(null);
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as {
        reply?: string;
        mode?: "ai" | "prepared";
        error?: string;
        explainDifferently?: string | null;
      };
      if (!response.ok) {
        const rate = response.status === 429;
        setError(data.error ?? t(lang, "error.generic"));
        setErrorAction(rate ? "rate" : "retry");
        setPending(false);
        return;
      }
      setMessages((list) => [
        ...list,
        { role: "tutor", text: data.reply ?? "", mode: data.mode, },
      ]);
      setPending(false);
    } catch {
      setError(
        es
          ? "Sin conexión. El acompañante necesita internet. Tus pistas preparadas están en cada hito y puedes reintentar cuando vuelvas."
          : "No connection. The companion needs internet. Prepared hints are inside each milestone, and you can retry when you are back.",
      );
      setErrorAction("retry");
      setPending(false);
    }
  }

  async function sendPayload(payload: Record<string, unknown>, shownMessage: string) {
    if (pending) return;
    setMessages((list) => [...list, { role: "user", text: shownMessage }]);
    setLastPayload(payload);
    await request(payload);
  }

  async function send(event?: React.FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const question = draft.trim();
    if (question.length < 2 || pending) return;
    setDraft("");
    setError(null);
    const payload = {
      message: question,
      milestoneId,
      style,
      hintLevel,
      teachingMode,
      explainDifferently: explainVariant ?? undefined,
    };
    await sendPayload(payload, question);
    setExplainVariant(null);
  }

  async function explainDifferently(variant: ExplainVariant) {
    if (pending) return;
    const meta = VARIANT_META[variant];
    const question = es ? meta.promptEs : meta.promptEn;
    setError(null);
    setExplainVariant(null);
    const payload = {
      message: question,
      milestoneId,
      style,
      hintLevel,
      teachingMode,
      explainDifferently: variant,
    };
    await sendPayload(payload, question);
  }

  async function retry() {
    if (!lastPayload || pending) return;
    await request(lastPayload);
  }

  async function clearConversation() {
    setClearing(true);
    setError(null);
    try {
      const response = await fetch("/api/tutor", { method: "DELETE" });
      if (!response.ok) throw new Error("failed");
      setMessages([]);
      setLastPayload(null);
    } catch {
      setError(es ? "No se pudo borrar la conversación." : "Could not clear the conversation.");
    } finally {
      setClearing(false);
    }
  }

  return (
    <div className="companion-grid">
      <aside className="companion-side">
        <section className="side-block">
          <label className="eyebrow" htmlFor="tutor-milestone">
            {es ? "Contexto de aprendizaje" : "Learning context"}
          </label>
          <select
            className="select"
            id="tutor-milestone"
            value={milestoneId}
            onChange={(event) => setMilestoneId(event.target.value)}
            style={{ marginTop: "0.45rem" }}
          >
            <option value="">{es ? "Sin hito abierto" : "No milestone open"}</option>
            {contexts.map((item) => (
              <option key={item.id} value={item.id}>
                {item.pathTitle} · {item.title}
              </option>
            ))}
          </select>
          {context ? (
            <>
              <h2 style={{ fontSize: "1.1rem", marginTop: "0.9rem" }}>{context.title}</h2>
              <p className="small muted" style={{ marginTop: "0.35rem" }}>{context.problem}</p>
            </>
          ) : (
            <p className="small muted" style={{ marginTop: "0.6rem" }}>
              {es
                ? "Elige un hito para que el acompañante conozca el tema y el problema."
                : "Choose a milestone so the companion knows the topic and problem."}
            </p>
          )}
        </section>

        {context && context.concepts.length > 0 ? (
          <section className="side-block">
            <p className="eyebrow">{es ? "Conceptos de esta lección" : "Concepts in this lesson"}</p>
            <ul className="concept-list">
              {context.concepts.slice(0, 5).map((concept) => (
                <li key={concept}>• {concept}</li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="side-block">
          <p className="eyebrow">{es ? "Lo que el acompañante sabe de ti" : "What the companion knows"}</p>
          <ul className="context-facts">
            <li><strong>{es ? "Meta" : "Goal"}:</strong> {contextFacts.goal}</li>
            <li><strong>{es ? "Ruta actual" : "Current path"}:</strong> {contextFacts.path}</li>
            <li><strong>{es ? "Tiempo" : "Time"}:</strong> {contextFacts.time}</li>
            <li><strong>{es ? "Conexión" : "Connectivity"}:</strong> {contextFacts.connectivity}</li>
            <li><strong>{es ? "Estilo" : "Style"}:</strong> {contextFacts.style}</li>
            <li>
              <strong>{es ? "Conceptos con evidencia" : "Concepts with evidence"}:</strong>{" "}
              {contextFacts.known.length ? contextFacts.known.join(", ") : es ? "aún ninguno" : "none yet"}
            </li>
            <li>
              <strong>{es ? "Para reforzar" : "To reinforce"}:</strong>{" "}
              {contextFacts.reinforce.length ? contextFacts.reinforce.join(", ") : es ? "nada marcado" : "none flagged"}
            </li>
            <li>
              <strong>{es ? "Proyectos completados" : "Completed projects"}:</strong>{" "}
              {contextFacts.projects.length ? contextFacts.projects.join(", ") : es ? "aún ninguno" : "none yet"}
            </li>
          </ul>
          <p className="tiny muted" style={{ marginTop: "0.45rem" }}>
            {es
              ? "Solo usamos datos educativos. No inferimos ingresos, inteligencia ni atributos personales. "
              : "We use educational facts only. We do not infer income, intelligence or personal attributes. "}
            <Link href="/settings" style={{ color: "var(--forest)", fontWeight: 600 }}>
              {es ? "Editar preferencias" : "Edit preferences"}
            </Link>
          </p>
        </section>

        <section className="side-block">
          <p className="eyebrow">{es ? "Preguntas sugeridas" : "Suggested questions"}</p>
          <div className="stack" style={{ gap: "0.45rem", marginTop: "0.5rem" }}>
            {suggestions[teachingMode].map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                className="suggest-btn"
                onClick={() => {
                  setDraft(suggestion);
                  inputRef.current?.focus();
                }}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </section>

        <section className="side-block">
          <p className={`companion-status ${aiConfigured ? "is-on" : "is-off"}`}>
            {aiConfigured
              ? es ? "Acompañante con IA conectado" : "AI companion connected"
              : es ? "Modo preparado · sin IA" : "Prepared mode · no AI"}
          </p>
          {!aiConfigured ? (
            <p className="tiny muted" style={{ marginTop: "0.4rem" }}>
              {es
                ? "No hay una clave de IA configurada. Recibirás respuestas preparadas de la lección, distintas según el modo y la opción «Explicar de otra forma». No simulamos respuestas de IA."
                : "No AI key is configured. You will get prepared lesson responses that differ by mode and by “Explain differently”. We do not simulate AI answers."}
            </p>
          ) : null}
          <p className="tiny muted" style={{ marginTop: "0.45rem" }}>
            {es
              ? "Tus preferencias de idioma y estilo se editan en Ajustes."
              : "Edit your language and style preferences in Settings."}
          </p>
        </section>
      </aside>

      <div className="companion-main">
        <section aria-label={es ? "Modo de enseñanza" : "Teaching mode"}>
          <p className="eyebrow" style={{ marginBottom: "0.5rem" }}>
            {es ? "Cómo quieres aprender hoy" : "How do you want to learn today"}
          </p>
          <div className="companion-modes" role="group" aria-label={es ? "Elegir modo de enseñanza" : "Choose teaching mode"}>
            {modes.map((mode) => {
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  type="button"
                  className="mode-btn"
                  aria-pressed={teachingMode === mode.id}
                  onClick={() => setTeachingMode(mode.id)}
                >
                  <Icon size={16} aria-hidden="true" />
                  {mode.label}
                </button>
              );
            })}
          </div>
          <p className="small muted" style={{ marginTop: "0.55rem" }}>{currentMode.description}</p>
        </section>

        <div className="dialogue" aria-live="polite" style={{ marginTop: "1.1rem" }}>
          {messages.length === 0 ? (
            <div className="turn" data-role="tutor">
              <span className="turn-who">{es ? "Acompañante" : "Companion"}</span>
              <div>
                <p className="turn-body">
                  {teachingMode === "socratic"
                    ? es
                      ? "Vamos a pensar juntos. Cuéntame qué parte del problema ya entiendes y te haré una pregunta para avanzar."
                      : "Let's think together. Tell me which part of the problem you already understand and I will ask a question to move forward."
                    : teachingMode === "practice"
                      ? es
                        ? "Practiquemos. Pídeme un ejercicio corto o escribe tu respuesta y te diré qué está bien y qué puedes mejorar."
                        : "Let's practise. Ask for a short exercise or write your answer and I will tell you what is right and what to improve."
                      : teachingMode === "debug"
                        ? es
                          ? "Enseñaré mi razonamiento paso a paso. Dime qué respuesta o paso crees que está mal y qué esperabas."
                          : "I will work through the reasoning step by step. Tell me which answer or step you think is wrong and what you expected."
                        : teachingMode === "mentor"
                          ? es
                            ? "Cuéntame en qué parte del proyecto estás. Te ayudaré a dividir el siguiente paso en acciones pequeñas y útiles."
                            : "Tell me where you are in the project. I will help you split the next step into small, useful actions."
                          : es
                            ? "Estoy aquí para explicar con calma, no para darte la respuesta hecha. Pregunta lo que no entiendas."
                            : "I am here to explain calmly, not to hand you the finished answer. Ask about anything you do not understand."}
                </p>
                <p className="turn-note">
                  {es ? "Elige un modo o pulsa «Explicar de otra forma»." : "Choose a mode or press “Explain differently”."}
                </p>
              </div>
            </div>
          ) : null}

          {messages.map((message, index) => (
            <div className="turn" data-role={message.role} key={index}>
              <span className="turn-who">
                {message.role === "user" ? es ? "Tú" : "You" : es ? "Acompañante" : "Companion"}
              </span>
              <div>
                <p className="turn-body" style={{ whiteSpace: "pre-wrap" }}>{message.text}</p>
                {message.role === "tutor" && message.mode ? (
                  <p className="turn-note">
                    {message.mode === "ai"
                      ? es ? "Generado por IA" : "Generated by AI"
                      : es ? "Respuesta preparada · sin IA" : "Prepared response · no AI"}
                  </p>
                ) : null}
              </div>
            </div>
          ))}

          {pending ? (
            <div className="turn" data-role="tutor">
              <span className="turn-who">{es ? "Acompañante" : "Companion"}</span>
              <p className="turn-body muted">{es ? "Preparando una respuesta…" : "Preparing a reply…"}</p>
            </div>
          ) : null}
          <div ref={bottomRef} />
        </div>

        {error ? (
          <div className="banner banner-danger stack" role="alert" style={{ marginTop: "1rem", gap: "0.4rem" }}>
            <p>{error}</p>
            {errorAction === "retry" && lastPayload ? (
              <div>
                <button type="button" className="btn btn-sm" onClick={retry} disabled={pending}>
                  <RefreshCw size={14} aria-hidden="true" /> {es ? "Reintentar" : "Retry"}
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="stack" style={{ marginTop: "1rem", gap: "0.55rem" }}>
          <p className="eyebrow">{es ? "Explicar de otra forma" : "Explain differently"}</p>
          <div className="explain-differently" role="group" aria-label={es ? "Explicar de otra forma" : "Explain differently"}>
            {(Object.keys(VARIANT_META) as ExplainVariant[]).map((variant) => (
              <button
                key={variant}
                type="button"
                className="btn btn-sm btn-quiet"
                onClick={async () => await explainDifferently(variant)}
                disabled={pending || !milestoneId}
                title={
                  !milestoneId
                    ? es
                      ? "Elige un hito para usar esta opción"
                      : "Choose a milestone to use this option"
                    : undefined
                }
              >
                {VARIANT_META[variant][lang]}
              </button>
            ))}
          </div>
        </div>

        <form className="composer stack" onSubmit={send} style={{ marginTop: "1rem" }}>
          <label className="label" htmlFor="tutor-input">{t(lang, "tutor.placeholder")}</label>
          <textarea
            className="textarea"
            id="tutor-input"
            ref={inputRef}
            rows={3}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div className="row-between" style={{ flexWrap: "wrap", gap: "0.6rem" }}>
            <span className="tiny muted">
              {es
                ? "El acompañante prioriza enseñar antes que dar respuestas hechas."
                : "The companion prioritises teaching over giving finished answers."}
            </span>
            <div className="row" style={{ gap: "0.4rem" }}>
              <button
                className="btn btn-sm btn-ghost"
                type="button"
                onClick={clearConversation}
                disabled={clearing || pending || messages.length === 0}
              >
                <Trash2 size={14} aria-hidden="true" /> {es ? "Nueva conversación" : "New conversation"}
              </button>
              <button className="btn btn-primary" type="submit" disabled={pending || draft.trim().length < 2}>
                <Send size={15} aria-hidden="true" />
                {pending ? t(lang, "common.loading") : t(lang, "tutor.send")}
              </button>
            </div>
          </div>
          <details className="companion-options">
            <summary>{es ? "Más opciones" : "More options"}</summary>
            <div className="two-col" style={{ marginTop: "0.8rem" }}>
              <div className="field">
                <label className="label" htmlFor="tutor-hint">{t(lang, "tutor.hintLevel")}</label>
                <select
                  className="select"
                  id="tutor-hint"
                  value={hintLevel}
                  onChange={(event) => setHintLevel(Number(event.target.value))}
                >
                  <option value={1}>01 · {es ? "Dirección" : "Direction"}</option>
                  <option value={2}>02 · {es ? "Concepto" : "Concept"}</option>
                  <option value={3}>03 · {es ? "Ejemplo parcial" : "Partial example"}</option>
                  <option value={4}>04 · {es ? "Solución posible" : "Possible solution"}</option>
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="tutor-style">{t(lang, "tutor.style")}</label>
                <select
                  className="select"
                  id="tutor-style"
                  value={style}
                  onChange={(event) => setStyle(event.target.value as ExplainStyle)}
                >
                  {STYLES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item[lang]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </details>
        </form>
      </div>
    </div>
  );
}
