"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CheckCircle2, RotateCcw } from "lucide-react";
import type { DiagnosticQuestion } from "@/content/diagnostics";
import { pickAdaptiveQuestion } from "@/content/diagnostics";
import type { Lang, Localized } from "@/lib/i18n";

interface ResultState {
  score: number;
  level: "foundation" | "building" | "confident";
  misconceptions: string[];
  recommendedMilestoneId: string | null;
  recommendedMilestoneTitle: Localized | null;
  nextHref: string;
}

const LEVEL_LABEL: Record<string, { en: string; es: string }> = {
  foundation: { en: "Start from the foundations", es: "Empieza por las bases" },
  building: { en: "Build on what you already know", es: "Construye sobre lo que ya sabes" },
  confident: { en: "You can try a later starting point", es: "Puedes probar un punto de partida más adelante" },
};

/**
 * Optional adaptive diagnostic. It asks at most four questions, explains each
 * answer and never presents a score as a grade or a mastery certificate.
 */
export function LearningDiagnostic({
  lang,
  pathId,
  pathTitle,
  questions,
  onboarding,
  firstMilestoneId,
  recommendedMilestoneId,
}: {
  lang: Lang;
  pathId: string;
  pathTitle: string;
  questions: DiagnosticQuestion[];
  onboarding: boolean;
  firstMilestoneId: string | null;
  recommendedMilestoneId: string | null;
}) {
  const es = lang === "es";
  const [phase, setPhase] = useState<"intro" | "question" | "result">("intro");
  const [current, setCurrent] = useState<DiagnosticQuestion | null>(null);
  const [difficulty, setDifficulty] = useState<1 | 2 | 3>(1);
  const [answers, setAnswers] = useState<{ questionId: string; answer: number }[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [result, setResult] = useState<ResultState | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maxQuestions = Math.min(4, questions.length);

  function loc(value: Localized) {
    return lang === "es" && value.es ? value.es : value.en;
  }

  function start() {
    const first = pickAdaptiveQuestion(questions, [], 1) ?? questions[0];
    setAnswers([]);
    setSelected(null);
    setRevealed(false);
    setDifficulty(first?.difficulty ?? 1);
    setCurrent(first ?? null);
    setResult(null);
    setPhase(first ? "question" : "result");
  }

  async function submitAll(finalAnswers: { questionId: string; answer: number }[]) {
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/diagnostic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pathId, answers: finalAnswers }),
      });
      const data = (await response.json()) as Partial<ResultState> & { error?: string };
      if (!response.ok) {
        setError(data.error ?? (es ? "No se pudo guardar el resultado." : "Could not save the result."));
        setPending(false);
        return;
      }
      setResult({
        score: data.score ?? 0,
        level: data.level ?? "foundation",
        misconceptions: data.misconceptions ?? [],
        recommendedMilestoneId: data.recommendedMilestoneId ?? null,
        recommendedMilestoneTitle: data.recommendedMilestoneTitle ?? null,
        nextHref: data.nextHref ?? `/paths/${pathId}`,
      });
      setPhase("result");
    } catch {
      setError(
        es
          ? "Sin conexión. El resultado no se guardó. Puedes saltar esta revisión y abrir tu ruta."
          : "No connection. The result was not saved. You can skip this check and open your path.",
      );
    } finally {
      setPending(false);
    }
  }

  function confirmAnswer() {
    if (!current || selected === null) return;
    setRevealed(true);
  }

  async function nextQuestion() {
    if (!current || selected === null) return;
    const nextAnswers = [...answers, { questionId: current.id, answer: selected }];
    setAnswers(nextAnswers);
    const wasCorrect = selected === current.answer;
    const nextDifficulty: 1 | 2 | 3 = wasCorrect
      ? difficulty === 1
        ? 2
        : 3
      : difficulty === 3
        ? 2
        : 1;
    setDifficulty(nextDifficulty);
    const next = nextAnswers.length >= maxQuestions
      ? null
      : pickAdaptiveQuestion(questions, nextAnswers.map((item) => item.questionId), nextDifficulty);
    if (!next) {
      await submitAll(nextAnswers);
      return;
    }
    setCurrent(next);
    setSelected(null);
    setRevealed(false);
  }

  const skipHref = onboarding ? `/paths/${pathId}` : `/paths/${pathId}`;
  const chosenMisconception =
    selected !== null && current && selected !== current.answer
      ? current.options[selected]?.misconception ?? null
      : null;

  return (
    <div className="diag-shell stack">
      {phase === "intro" ? (
        <section className="diag-card stack">
          <p className="eyebrow">{es ? "Revisión opcional" : "Optional check"}</p>
          <h2 style={{ fontSize: "1.6rem" }}>
            {es ? `¿Dónde te conviene empezar en «${pathTitle}»?` : `Where should you start in “${pathTitle}”?`}
          </h2>
          <p className="prose">
            {es
              ? "Responde hasta cuatro preguntas cortas. No es un examen y no hay nota. Sirve para sugerir un punto de partida y detectar ideas que conviene aclarar."
              : "Answer up to four short questions. It is not an exam and there is no grade. It suggests a starting point and finds ideas worth clearing up."}
          </p>
          <ul className="small muted" style={{ paddingLeft: "1.1rem", display: "grid", gap: "0.25rem" }}>
            <li>{es ? "Cada respuesta tiene una explicación." : "Every answer has an explanation."}</li>
            <li>{es ? "La dificultad cambia según tus respuestas." : "The difficulty changes with your answers."}</li>
            <li>{es ? "Puedes saltarla y empezar la primera lección." : "You can skip it and start the first lesson."}</li>
            <li>{es ? "Completar una lección no cuenta como dominio: hace falta práctica y repaso." : "Finishing a lesson is not mastery: practice and review are needed."}</li>
          </ul>
          {error ? <p className="banner banner-warn" role="status">{error}</p> : null}
          <div className="row">
            <button className="btn btn-primary" type="button" onClick={start} disabled={pending || questions.length === 0}>
              {es ? "Empezar la revisión" : "Start the check"} <ArrowRight size={16} aria-hidden="true" />
            </button>
            <Link className="btn btn-quiet" href={skipHref}>
              {es ? "Saltar por ahora" : "Skip for now"}
            </Link>
            {!onboarding ? (
              <Link className="btn btn-quiet" href={`/paths/${pathId}`}>
                {es ? "Volver a la ruta" : "Back to path"}
              </Link>
            ) : null}
          </div>
          {recommendedMilestoneId ? (
            <p className="tiny muted">
              {es
                ? "Ya tienes una revisión guardada. Puedes repetirla cuando quieras."
                : "You already have a saved check. You can retake it at any time."}
            </p>
          ) : null}
        </section>
      ) : null}

      {phase === "question" && current ? (
        <section className="diag-card stack" aria-live="polite">
          <div className="row-between">
            <p className="eyebrow">
              {es ? "Pregunta" : "Question"} {answers.length + 1} / {maxQuestions}
            </p>
            <button className="btn btn-sm btn-quiet" type="button" onClick={() => setPhase("intro")}>
              {es ? "Salir" : "Exit"}
            </button>
          </div>
          <div className="diag-progress" aria-hidden="true">
            {Array.from({ length: maxQuestions }).map((_, index) => (
              <span key={index} data-done={index <= answers.length ? "true" : "false"} />
            ))}
          </div>
          <h2 style={{ fontSize: "1.35rem" }}>{loc(current.prompt)}</h2>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }} disabled={revealed}>
            <legend className="sr-only">{loc(current.prompt)}</legend>
            <div className="activity-options">
              {current.options.map((option, index) => (
                <label className="diag-option" key={index}>
                  <input
                    type="radio"
                    name={current.id}
                    checked={selected === index}
                    onChange={() => setSelected(index)}
                    disabled={revealed}
                  />
                  <span>{loc(option.label)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {revealed ? (
            <div className="diag-explain stack" style={{ gap: "0.4rem" }}>
              <p className="small" style={{ fontWeight: 600, color: selected === current.answer ? "var(--ok-ink)" : "var(--warn-ink)" }}>
                {selected === current.answer
                  ? es ? "Correcto. Así funciona:" : "Correct. Here is why:"
                  : es ? "Todavía no. Así funciona:" : "Not yet. Here is why:"}
              </p>
              <p className="small">{loc(current.explanation)}</p>
              {chosenMisconception ? (
                <p className="small muted">
                  {es ? "Idea común que conviene revisar: " : "Common idea to review: "}
                  {loc(chosenMisconception)}
                </p>
              ) : null}
            </div>
          ) : null}

          {error ? <p className="banner banner-danger" role="alert">{error}</p> : null}

          <div className="row">
            {!revealed ? (
              <button className="btn btn-primary" type="button" onClick={confirmAnswer} disabled={selected === null}>
                {es ? "Comprobar respuesta" : "Check answer"}
              </button>
            ) : (
              <button className="btn btn-primary" type="button" onClick={nextQuestion} disabled={pending}>
                {pending
                  ? es ? "Guardando…" : "Saving…"
                  : answers.length + 1 >= maxQuestions
                    ? es ? "Ver mi punto de partida" : "See my starting point"
                    : es ? "Siguiente pregunta" : "Next question"}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            )}
            <Link className="btn btn-quiet" href={skipHref}>
              {es ? "Saltar" : "Skip"}
            </Link>
          </div>
        </section>
      ) : null}

      {phase === "result" && result ? (
        <section className="diag-card stack" aria-live="polite">
          <div className="row" style={{ gap: "0.5rem" }}>
            <CheckCircle2 size={22} aria-hidden="true" style={{ color: "var(--forest)" }} />
            <p className="eyebrow">{es ? "Tu punto de partida" : "Your starting point"}</p>
          </div>
          <h2 style={{ fontSize: "1.6rem" }}>{LEVEL_LABEL[result.level][lang]}</h2>
          <p className="prose">
            {result.recommendedMilestoneTitle ? (
              es
                ? `Sugerimos empezar en «${loc(result.recommendedMilestoneTitle)}». Ahora está abierto para ti, junto con los hitos anteriores.`
                : `We suggest starting with “${loc(result.recommendedMilestoneTitle)}”. It is now open for you, along with the earlier milestones.`
            ) : (
              es
                ? "Puedes empezar por el primer hito de la ruta."
                : "You can start with the first milestone of the path."
            )}
          </p>
          <p className="banner">
            {es
              ? "Esta revisión no otorga dominio ni desbloquea todo el curso. El dominio se calcula con trabajo práctico, práctica repetida, explicación y repaso."
              : "This check does not grant mastery or unlock the whole course. Mastery is estimated from practical work, repeated practice, explanation and review."}
          </p>
          {result.misconceptions.length > 0 ? (
            <div className="stack" style={{ gap: "0.35rem" }}>
              <p className="eyebrow">{es ? "Ideas para aclarar" : "Ideas to clear up"}</p>
              <ul className="small muted" style={{ paddingLeft: "1.1rem", display: "grid", gap: "0.25rem" }}>
                {result.misconceptions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="row">
            {result.recommendedMilestoneId && result.recommendedMilestoneId === firstMilestoneId ? (
              <Link className="btn btn-primary" href={`/learn/${pathId}/${result.recommendedMilestoneId}`}>
                {es ? "Abrir el primer hito" : "Open the first milestone"} <ArrowRight size={16} aria-hidden="true" />
              </Link>
            ) : result.recommendedMilestoneId ? (
              <Link className="btn btn-primary" href={`/learn/${pathId}/${result.recommendedMilestoneId}`}>
                {es ? "Empezar en mi punto sugerido" : "Start at my suggested point"} <ArrowRight size={16} aria-hidden="true" />
              </Link>
            ) : null}
            <Link className="btn btn-quiet" href={result.nextHref}>
              {es ? "Ver la ruta" : "See the path"}
            </Link>
            <Link className="btn btn-quiet" href="/blueprint">
              {es ? "Crear un plan de aprendizaje" : "Create a learning blueprint"}
            </Link>
          </div>
          <div className="row">
            <button className="btn btn-sm btn-ghost" type="button" onClick={() => setPhase("intro")}>
              <RotateCcw size={15} aria-hidden="true" /> {es ? "Repetir la revisión" : "Retake the check"}
            </button>
            <span className="tiny muted">
              {es ? "Tu resultado queda guardado en tu cuenta." : "Your result is saved to your account."}
            </span>
          </div>
        </section>
      ) : null}
    </div>
  );
}
