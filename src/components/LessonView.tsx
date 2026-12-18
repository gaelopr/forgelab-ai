"use client";

import Link from "next/link";
import { useEffect, useRef, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, Circle, Lightbulb, Star } from "lucide-react";
import { SandboxRunner } from "./SandboxRunner";
import { FeedbackArt, StepArt, type LessonStepArtId } from "./illustrations/LessonArt";
import { Mascot } from "./illustrations/WorldArt";
import { ActivityPlayer } from "./ActivityPlayer";
import { runChecks, scoreOf, type CheckResult } from "@/lib/validation";
import { queueProgress } from "@/lib/offline";
import { skillLabel } from "@/lib/curriculum";
import { getActivities } from "@/content/activities";
import type { Milestone } from "@/content/types";
import { pick, t, type Lang, type Localized } from "@/lib/i18n";
import { nowMs } from "@/lib/time";

type StepId = "problem" | "understand" | "action" | "build" | "feedback" | "reflect" | "complete";

const STEPS: { id: StepId; key: Parameters<typeof t>[1] }[] = [
  { id: "problem", key: "lesson.context" },
  { id: "understand", key: "lesson.theory" },
  { id: "action", key: "lesson.guided" },
  { id: "build", key: "lesson.handsOn" },
  { id: "feedback", key: "lesson.validation" },
  { id: "reflect", key: "lesson.reflection" },
  { id: "complete", key: "lesson.complete" },
];

const CODE_LANGUAGES = ["javascript", "html", "python"];

export function LessonView({
  milestone,
  pathId,
  projectId,
  lang,
  contentLang,
  nextMilestoneId,
  nextMilestoneTitle,
  alreadyCompleted,
  savedCode,
  savedReflection,
  lowBandwidth,
  skillWhy,
}: {
  milestone: Milestone;
  pathId: string;
  projectId: string;
  lang: Lang;
  contentLang: Lang;
  nextMilestoneId: string | null;
  nextMilestoneTitle: string | null;
  alreadyCompleted: boolean;
  savedCode: string;
  savedReflection: string;
  lowBandwidth: boolean;
  skillWhy: Localized;
}) {
  const es = lang === "es";
  const [step, setStep] = useState<StepId>(alreadyCompleted ? "complete" : "problem");
  const [code, setCode] = useState(savedCode || (alreadyCompleted ? milestone.handsOn.starter : ""));
  const [reflection, setReflection] = useState(savedReflection);
  const [output, setOutput] = useState("");
  const [runToken, setRunToken] = useState(0);
  const [results, setResults] = useState<CheckResult[] | null>(null);
  const [hintLevel, setHintLevel] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [explainVariant, setExplainVariant] = useState<
    "simpler" | "real_world" | "diagram" | "smaller_steps" | "practice_question" | "why_matters" | null
  >(null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "queued" | "error">("idle");
  const [completed, setCompleted] = useState(alreadyCompleted);
  const [copiedEvidence, setCopiedEvidence] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const stepHeading = useRef<HTMLHeadingElement | null>(null);
  const railRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    railRef.current
      ?.querySelector<HTMLElement>('[aria-current="step"]')
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [step]);

  function goToStep(next: StepId) {
    setStep(next);
    stepHeading.current?.focus();
  }

  const translationMissing = contentLang === "es" && !milestone.title.es;
  const score = useMemo(() => (results ? scoreOf(results) : 0), [results]);
  const allPassed = results ? results.every((result) => result.passed) : false;
  const reflectionOk = reflection.trim().length >= 10;
  const stepIndex = STEPS.findIndex((item) => item.id === step);
  const isCode = CODE_LANGUAGES.includes(milestone.handsOn.language);
  const canRun = milestone.handsOn.language === "javascript" || milestone.handsOn.language === "html";
  const activities = useMemo(() => getActivities(milestone.id), [milestone.id]);
  const practiceActivity = activities.find((item) => item.type !== "project_submission");
  const explainOptions: { id: NonNullable<typeof explainVariant>; label: string }[] = [
    { id: "simpler", label: es ? "Más fácil" : "More simply" },
    { id: "real_world", label: es ? "Ejemplo real" : "Real-world example" },
    { id: "diagram", label: es ? "Diagrama" : "Diagram" },
    { id: "smaller_steps", label: es ? "Pasos pequeños" : "Smaller steps" },
    { id: "practice_question", label: es ? "Pregunta de práctica" : "Practice question" },
    { id: "why_matters", label: es ? "Por qué importa" : "Why it matters" },
  ];

  async function copyEvidence() {
    const skills = milestone.skills.map((id) => pick(skillLabel(id), lang)).join(", ");
    const text = `${pick(milestone.title, lang)}\n${reflection.trim()}\n${es ? "Habilidades" : "Skills"}: ${skills}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedEvidence(true);
      window.setTimeout(() => setCopiedEvidence(false), 2500);
    } catch {
      setCopiedEvidence(false);
      setMessage(
        es
          ? "No se pudo copiar. Selecciona el texto de la sugerencia y cópialo a mano."
          : "Could not copy. Select the suggestion text and copy it by hand.",
      );
    }
  }

  function check() {
    const next = runChecks(milestone.handsOn.checks, code, output);
    setResults(next);
    setMessage(null);
    goToStep("feedback");
  }

  async function save(complete: boolean) {
    setStatus("saving");
    setMessage(null);
    const payload = {
      milestoneId: milestone.id,
      pathId,
      projectId,
      status: complete ? ("completed" as const) : ("in_progress" as const),
      score: results ? scoreOf(results) : 0,
      evidence: JSON.stringify({ code, output }),
      reflection,
      updatedAt: nowMs(),
    };
    let response: Response | null = null;
    try {
      response = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          milestoneId: milestone.id,
          code,
          output,
          reflection,
          complete,
        }),
      });
    } catch {
      try {
        await queueProgress(payload);
        setStatus("queued");
        setMessage(t(lang, "lesson.offlineNotice"));
      } catch {
        setStatus("error");
        setMessage(
          es
            ? "Sin conexión y este navegador no pudo guardar tu trabajo. Copia tu texto antes de cerrar."
            : "No connection and this browser could not save your work. Copy your text before closing.",
        );
      }
      return;
    }
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      setStatus("error");
      setMessage(data.error ?? (es ? "No se pudo guardar este paso. Revisa el mensaje e intenta de nuevo." : "Could not save this step. Read the message and try again."));
      return;
    }
    try {
      const data = (await response.json()) as { status: string; results: CheckResult[] };
      setResults(data.results);
      if (data.status === "completed") {
        setCompleted(true);
        setStatus("saved");
        setMessage(t(lang, "lesson.allPassed"));
        if (complete) goToStep("complete");
      } else {
        setStatus("saved");
        setMessage(t(lang, "lesson.someFailed"));
      }
    } catch {
      setStatus("error");
      setMessage(es ? "La respuesta del servidor no se pudo leer. Tu trabajo sigue en la página." : "The server response could not be read. Your work is still on the page.");
    }
  }

  const guidance: Record<StepId, string> = {
    problem: es
      ? "Lee la situación. No hay respuestas incorrectas: escribe lo que ya sabes."
      : "Read the situation. There are no wrong answers: write what you already know.",
    understand: es
      ? "Lee una idea a la vez. Tómate tu tiempo. Si algo no está claro, pide otra explicación."
      : "Read one idea at a time. Take your time. If something is not clear, ask for another explanation.",
    action: es
      ? "Mira el ejemplo y prueba la práctica. Puedes pedir una pista cuando quieras."
      : "Look at the example and try the practice. You can ask for a hint at any time.",
    build: es
      ? "Crea tu respuesta. Revisa tu trabajo cuando te sientas listo."
      : "Make your answer. Check your work when you feel ready.",
    feedback: es
      ? "Mira cada punto con calma. Si algo falta, vuelve y prueba otra vez."
      : "Look at each point calmly. If something is missing, go back and try again.",
    reflect: es
      ? "Explica la idea con tus propias palabras. Así la recuerdas mejor."
      : "Explain the idea in your own words. That helps you remember it better.",
    complete: es
      ? "Lo lograste. Mira lo que puedes hacer ahora y elige tu siguiente paso."
      : "You did it. See what you can do now and choose your next step.",
  };
  const stepNumber = String(stepIndex + 1).padStart(2, "0");
  const stepTotal = String(STEPS.length).padStart(2, "0");
  const stepPercent = Math.round(((stepIndex + 1) / STEPS.length) * 100);
  const artStep: LessonStepArtId = step;

  return (
    <div className="stack-lg">
      {translationMissing ? <p className="banner banner-warn">{t(lang, "lesson.translation")}</p> : null}
      {message ? (
        <p
          className={`banner ${status === "queued" ? "banner-warn" : status === "error" ? "banner-danger" : "banner-ok"}`}
          role="status"
        >
          {message}
        </p>
      ) : null}

      <div className="lesson-grid">
        <aside className="lesson-rail" ref={railRef}>
          <div className="lesson-rail-head">
            <p className="eyebrow">
              {t(lang, "lesson.step")} {stepNumber} / {stepTotal}
            </p>
            <span className="lesson-rail-count" aria-hidden="true">
              {stepIndex + 1}/{STEPS.length}
            </span>
          </div>
          <div className="lesson-rail-bar" aria-hidden="true">
            <span style={{ width: `${stepPercent}%` }} />
          </div>
          <nav aria-label={t(lang, "lesson.steps")}>
            <ol>
              {STEPS.map((item, index) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-current={step === item.id ? "step" : undefined}
                    aria-label={`${t(lang, "lesson.step")} ${index + 1}: ${t(lang, item.key)}`}
                    data-done={index < stepIndex}
                    onClick={() => goToStep(item.id)}
                    onFocus={(event) => event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })}
                  >
                    <span className="n">{index < stepIndex ? "✓" : String(index + 1).padStart(2, "0")}</span>
                    <span>{t(lang, item.key)}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <div className="stack" style={{ minWidth: 0, gap: "1.4rem" }}>
          <header className="lesson-guide" data-step={step}>
            <div className="lesson-guide-copy">
              <p className="eyebrow">
                {t(lang, "lesson.step")} {stepNumber} / {stepTotal}
              </p>
              <h2 ref={stepHeading} tabIndex={-1} className="step-heading">
                {t(lang, STEPS[stepIndex].key)}
              </h2>
              <p className="lesson-guide-text">{guidance[step]}</p>
              <div className="lesson-guide-progress" aria-hidden="true">
                <span style={{ width: `${stepPercent}%` }} />
              </div>
            </div>
            <div className="lesson-guide-art" aria-hidden="true">
              <StepArt step={artStep} />
            </div>
          </header>

          {step === "problem" ? (
            <section className="lesson-step-card lesson-step-problem stack" data-step="problem">
              <div className="lesson-warmup">
                <div className="lesson-mascot-box" aria-hidden="true">
                  <Mascot className="lesson-mascot" />
                </div>
                <div className="stack" style={{ gap: "0.2rem" }}>
                  <strong className="lesson-warmup-title">
                    {es ? "Empieza con curiosidad" : "Start with curiosity"}
                  </strong>
                  <p className="small muted">
                    {es
                      ? "Lee la situación y escribe lo que ya sabes. No hay respuestas incorrectas."
                      : "Read the situation and write what you already know. There are no wrong answers."}
                  </p>
                </div>
              </div>
              <p className="small muted">{pick(milestone.building, lang)}</p>
              <p className="prose">{pick(milestone.problem, lang)}</p>
              <div className="row" style={{ gap: "0.5rem" }}>
                <span className="badge">{milestone.minutes} {t(lang, "common.minutes")}</span>
                <span className="badge">
                  {milestone.offline ? t(lang, "common.offlineReady") : t(lang, "common.onlineOnly")}
                </span>
              </div>

              <div className="stack" style={{ marginTop: "0.4rem" }}>
                <h3 style={{ fontSize: "1.15rem" }}>{t(lang, "lesson.activation")}</h3>
                <p className="small muted">
                  {es
                    ? "No hay respuestas incorrectas aquí. Solo queremos saber desde dónde empezar."
                    : "There are no wrong answers here. We only want to know where to start."}
                </p>
                {milestone.activation.map((question, index) => (
                  <div className="field" key={index}>
                    <label className="label" htmlFor={`activation-${index}`}>
                      {pick(question, lang)}
                    </label>
                    <textarea className="textarea" id={`activation-${index}`} rows={2} />
                  </div>
                ))}
              </div>
              <div>
                <button className="btn btn-primary" type="button" onClick={() => goToStep("understand")}>
                  {t(lang, "common.next")} <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </section>
          ) : null}

          {step === "understand" ? (
            <section className="lesson-step-card lesson-step-understand stack" data-step="understand">
              <div className="lesson-tip">
                <Lightbulb size={18} aria-hidden="true" />
                <p className="small">
                  {es
                    ? "Lee una idea a la vez. Si algo no está claro, elige «Explicar de otra forma»."
                    : "Read one idea at a time. If something is not clear, choose “Explain differently” below."}
                </p>
              </div>
              {milestone.theory.map((section, index) => (
                <article key={index} className="theory-block stack" style={{ gap: "0.55rem" }}>
                  <h3 style={{ fontSize: "1.2rem" }}>{pick(section.heading, lang)}</h3>
                  <p className="prose">{pick(section.body, lang)}</p>
                  {section.example && !lowBandwidth ? (
                    <pre className="code" tabIndex={0}>{section.example}</pre>
                  ) : null}
                </article>
              ))}

              <div className="stack" style={{ gap: "0.6rem" }}>
                <p className="eyebrow">{es ? "Explicar de otra forma" : "Explain differently"}</p>
                <div className="explain-differently" role="group" aria-label={es ? "Elegir otra explicación" : "Choose another explanation"}>
                  {explainOptions.map((option) => (
                    <button
                      key={option.id}
                      className="btn btn-sm btn-quiet"
                      type="button"
                      aria-pressed={explainVariant === option.id}
                      onClick={() => setExplainVariant((value) => (value === option.id ? null : option.id))}
                    >
                      {option.id === "simpler" ? <Lightbulb size={15} aria-hidden="true" /> : null}
                      {option.label}
                    </button>
                  ))}
                </div>
                {explainVariant ? (
                  <div className="banner" aria-live="polite">
                    <p className="eyebrow" style={{ marginBottom: "0.35rem" }}>
                      {es ? "Otra forma de verlo" : "Another way to see it"} · {
                        explainOptions.find((item) => item.id === explainVariant)?.label
                      }
                    </p>
                    {explainVariant === "simpler" ? (
                      <div className="stack" style={{ gap: "0.35rem" }}>
                        <p>{pick(milestone.hints[0], lang)}</p>
                        <p className="small muted">
                          {es ? "Idea clave: " : "Key idea: "}
                          {pick(milestone.theory[0]?.heading ?? milestone.title, lang)}.
                        </p>
                      </div>
                    ) : null}
                    {explainVariant === "real_world" ? (
                      <div className="stack" style={{ gap: "0.35rem" }}>
                        <p>{pick(milestone.problem, lang)}</p>
                        <p className="small">{pick(milestone.building, lang)}</p>
                      </div>
                    ) : null}
                    {explainVariant === "diagram" ? (
                      <div className="stack" style={{ gap: "0.35rem" }}>
                        <div className="banner" style={{ background: "var(--surface)" }}>
                          <p className="small">{pick(milestone.problem, lang)}</p>
                        </div>
                        {milestone.theory.map((section, index) => (
                          <div key={index} className="stack" style={{ gap: "0.2rem" }}>
                            <p className="tiny muted" aria-hidden="true" style={{ textAlign: "center" }}>↓</p>
                            <div className="banner" style={{ background: "var(--surface)", padding: "0.65rem 0.8rem" }}>
                              <p className="small"><strong>{index + 1}.</strong> {pick(section.heading, lang)}</p>
                            </div>
                          </div>
                        ))}
                        <p className="tiny muted" aria-hidden="true" style={{ textAlign: "center" }}>↓</p>
                        <div className="banner" style={{ background: "var(--forest-wash)", padding: "0.65rem 0.8rem" }}>
                          <p className="small">{pick(milestone.building, lang)}</p>
                        </div>
                        <p className="small muted">
                          {es
                            ? "Cada caja es una parte del problema. Las flechas muestran el orden; no es una ilustración a escala."
                            : "Each box is one part of the problem. The arrows show the order; this is not a to-scale illustration."}
                        </p>
                      </div>
                    ) : null}
                    {explainVariant === "smaller_steps" ? (
                      <ol className="small" style={{ paddingLeft: "1.1rem", display: "grid", gap: "0.25rem" }}>
                        {milestone.guided.slice(0, 3).map((step, index) => (
                          <li key={index}>{pick(step, lang)}</li>
                        ))}
                      </ol>
                    ) : null}
                    {explainVariant === "practice_question" ? (
                      <div className="stack" style={{ gap: "0.3rem" }}>
                        <p>
                          {practiceActivity
                            ? pick(practiceActivity.prompt, lang)
                            : pick(milestone.activation[0], lang)}
                        </p>
                        <p className="small muted">
                          {es ? "Criterio: " : "Criterion: "}{pick(milestone.criteria[0], lang)}
                        </p>
                      </div>
                    ) : null}
                    {explainVariant === "why_matters" ? (
                      <div className="stack" style={{ gap: "0.3rem" }}>
                        <p>{pick(skillWhy, lang)}</p>
                        <p className="small muted">{pick(milestone.building, lang)}</p>
                      </div>
                    ) : null}
                  </div>
                ) : null}
                <p className="tiny muted">
                  {es ? "¿Quieres otra explicación guiada? " : "Want another guided explanation? "}
                  <Link href={`/tutor?milestone=${milestone.id}&explain=${explainVariant ?? "simpler"}`} style={{ color: "var(--forest)", fontWeight: 600 }}>
                    {es ? "Pregunta al acompañante" : "Ask the companion"} →
                  </Link>
                </p>
              </div>

              <div>
                <button className="btn btn-primary" type="button" onClick={() => goToStep("action")}>
                  {t(lang, "common.next")} <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </section>
          ) : null}

          {step === "action" ? (
            <section className="lesson-step-card lesson-step-action stack" data-step="action">
              <div className="lesson-tip">
                <Star size={17} aria-hidden="true" />
                <p className="small">
                  {es
                    ? "Sigue los pasos en orden. Puedes practicar varias veces sin prisa."
                    : "Follow the steps in order. You can practise as many times as you like."}
                </p>
              </div>
              <ol className="prose stack" style={{ paddingLeft: "1.2rem", gap: "0.55rem" }}>
                {milestone.guided.map((item, index) => (
                  <li key={index}>{pick(item, lang)}</li>
                ))}
              </ol>

              {activities.length > 0 ? (
                <div className="stack" style={{ gap: "0.55rem" }}>
                  <h3 style={{ fontSize: "1.1rem" }}>
                    {es ? "Practica antes de construir" : "Practise before you build"}
                  </h3>
                  <ActivityPlayer milestoneId={milestone.id} activities={activities} lang={lang} />
                </div>
              ) : null}

              <div className="hint-box stack" style={{ gap: "0.55rem" }}>
                <div className="row">
                  <button
                    className="btn btn-sm btn-quiet"
                    type="button"
                    onClick={() => setHintLevel((value) => Math.min(milestone.hints.length, value + 1))}
                    disabled={hintLevel >= milestone.hints.length}
                  >
                    <Lightbulb size={16} aria-hidden="true" />
                    {hintLevel >= milestone.hints.length
                      ? es ? "Todas las pistas abiertas" : "All hints shown"
                      : `${t(lang, "lesson.showHint")} (${hintLevel}/${milestone.hints.length})`}
                  </button>
                </div>
                {hintLevel > 0 ? (
                  <div className="stack" style={{ gap: "0.5rem" }} aria-live="polite">
                    {milestone.hints.slice(0, hintLevel).map((hint, index) => (
                      <p className="banner" key={index}>
                        <strong style={{ display: "block", marginBottom: "0.2rem" }}>
                          {t(lang, "lesson.hint")} {index + 1}
                        </strong>
                        {pick(hint, lang)}
                      </p>
                    ))}
                  </div>
                ) : null}
              </div>

              <div>
                <button className="btn btn-primary" type="button" onClick={() => goToStep("build")}>
                  {t(lang, "common.next")} <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </section>
          ) : null}

          {step === "build" ? (
            <section className="lesson-step-card lesson-step-build stack" data-step="build">
              <div className="lesson-warmup lesson-warmup-build">
                <div className="lesson-mascot-box" aria-hidden="true">
                  <Mascot className="lesson-mascot" mood="wink" />
                </div>
                <div className="stack" style={{ gap: "0.2rem" }}>
                  <strong className="lesson-warmup-title">
                    {es ? "Es tu turno de crear" : "Your turn to create"}
                  </strong>
                  <p className="prose small">{pick(milestone.handsOn.instructions, lang)}</p>
                </div>
              </div>
              {milestone.handsOn.language === "python" ? (
                <p className="banner banner-warn">{t(lang, "workspace.pythonNote")}</p>
              ) : null}
              <div className="field">
                <label className="label" htmlFor="lesson-code">
                  {isCode
                    ? es ? "Tu código" : "Your code"
                    : milestone.handsOn.language === "writing"
                      ? es ? "Tu texto" : "Your writing"
                      : es ? "Tu hoja de trabajo" : "Your worksheet"}
                </label>
                <textarea
                  className={isCode ? "editor" : "editor-light"}
                  id="lesson-code"
                  spellCheck={!isCode}
                  rows={isCode ? undefined : 12}
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                />
              </div>
              <div className="row">
                {canRun ? (
                  <button className="btn btn-quiet" type="button" onClick={() => setRunToken((value) => value + 1)}>
                    {t(lang, "workspace.run")}
                  </button>
                ) : null}
                <button className="btn btn-primary" type="button" onClick={check}>
                  {t(lang, "lesson.check")}
                </button>
                <button
                  className="btn btn-ghost"
                  type="button"
                  aria-expanded={showSolution}
                  onClick={() => setShowSolution((value) => !value)}
                >
                  {t(lang, "lesson.showSolution")}
                </button>
              </div>
              {milestone.handsOn.language === "javascript" || milestone.handsOn.language === "html" ? (
                <SandboxRunner
                  code={code}
                  language={milestone.handsOn.language}
                  runToken={runToken}
                  onResult={setOutput}
                  lang={lang}
                />
              ) : milestone.handsOn.language === "python" ? (
                <div>
                  <a
                    className="btn btn-sm btn-quiet"
                    href={`data:text/plain;charset=utf-8,${encodeURIComponent(code)}`}
                    download={`${milestone.id}.py`}
                  >
                    {es ? "Descargar mi archivo .py" : "Download my .py file"}
                  </a>
                </div>
              ) : null}
              {showSolution ? (
                <div className="stack" style={{ gap: "0.5rem" }}>
                  <p className="eyebrow">{es ? "Solución de ejemplo" : "Example solution"}</p>
                  <pre className="code" tabIndex={0}>{milestone.handsOn.solution}</pre>
                  <p className="small muted">
                    {es
                      ? "Lee la solución y luego escribe la tuya sin mirar. Copiar no crea habilidad."
                      : "Read the solution, then write yours without looking. Copying does not build skill."}
                  </p>
                </div>
              ) : null}
            </section>
          ) : null}

          {step === "feedback" ? (
            <section className="lesson-step-card lesson-step-feedback stack" data-step="feedback">
              <div className="lesson-criteria">
                <p className="eyebrow" style={{ marginBottom: "0.45rem" }}>
                  {es ? "Lo que debe tener tu trabajo" : "What your work needs"}
                </p>
                <ul className="prose stack" style={{ paddingLeft: "1.2rem", gap: "0.3rem" }}>
                  {milestone.criteria.map((item, index) => (
                    <li key={index} className="small">{pick(item, lang)}</li>
                  ))}
                </ul>
              </div>

              {results ? (
                <div className="stack">
                  <div className={`feedback-hero ${allPassed ? "feedback-pass" : "feedback-retry"}`}>
                    <div className="feedback-hero-art" aria-hidden="true">
                      <FeedbackArt pass={allPassed} />
                    </div>
                    <div className="stack" style={{ gap: "0.25rem", minWidth: 0 }}>
                      <p className="eyebrow">
                        {allPassed ? (es ? "¡Muy bien!" : "Great work!") : es ? "Casi lo tienes" : "Almost there"}
                      </p>
                      <h3 style={{ fontSize: "1.25rem" }}>
                        {allPassed
                          ? es ? "Tu trabajo está listo." : "Your work is ready."
                          : es ? "Revisa los puntos y prueba otra vez." : "Look at the points and try once more."}
                      </h3>
                      <p className="small muted">
                        {allPassed
                          ? es ? "Cumpliste todos los puntos. Ahora piensa en cómo lo hiciste." : "You met every point. Now think about how you did it."
                          : es ? "Cada punto marcado es una pista que te ayuda. No es un castigo." : "Each marked point is a hint that helps you. It is not a punishment."}
                      </p>
                      <span className={`badge ${allPassed ? "badge-ok" : "badge-warn"}`} style={{ justifySelf: "start" }}>
                        {score}% · {allPassed ? (es ? "Listo" : "Ready") : es ? "Sigue mejorando" : "Keep improving"}
                      </span>
                    </div>
                  </div>
                  <ul className="check-list">
                    {milestone.handsOn.checks.map((checkItem) => {
                      const result = results.find((item) => item.id === checkItem.id);
                      return (
                        <li key={checkItem.id} className={`check-item ${result?.passed ? "check-item-pass" : "check-item-fail"}`}>
                          <span className={`check-mark ${result?.passed ? "check-pass" : "check-fail"}`} aria-hidden="true">
                            {result?.passed ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                          </span>
                          <span>
                            <strong>{pick(checkItem.label, lang)}</strong>
                            <span className="small muted" style={{ display: "block" }}>
                              {result?.passed
                                ? es
                                  ? "Muy bien. Esta parte muestra tu progreso."
                                  : "Good. This part shows your progress."
                                : es
                                  ? "Todavía falta. Revisa este punto y prueba otra vez."
                                  : "Not yet. Look at this part again and try once more."}
                            </span>
                            <span className="sr-only">
                              {result?.passed
                                ? es ? "cumplido" : "passed"
                                : es ? "sin cumplir" : "not passed"}
                            </span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="small muted">
                    {allPassed
                      ? es
                        ? "Puedes continuar a la reflexión y guardar tu trabajo."
                        : "You can continue to the reflection and save your work."
                      : es
                        ? "Vuelve a construir, corrige los puntos marcados y revisa otra vez."
                        : "Go back to build, fix the marked points and check again."}
                  </p>
                  <div className="row">
                    <button className="btn btn-quiet" type="button" onClick={() => goToStep("build")}>
                      ← {es ? "Volver a construir" : "Back to build"}
                    </button>
                    <button className="btn btn-primary" type="button" onClick={() => goToStep("reflect")}>
                      {t(lang, "common.next")} <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="stack">
                  <p className="small muted">
                    {es
                      ? "Escribe tu trabajo y pulsa Revisar mi trabajo."
                      : "Write your work and press Check my work."}
                  </p>
                  <div>
                    <button className="btn btn-quiet" type="button" onClick={() => goToStep("build")}>
                      ← {t(lang, "common.back")}
                    </button>
                  </div>
                </div>
              )}
            </section>
          ) : null}

          {step === "reflect" ? (
            <section className="lesson-step-card lesson-step-reflect stack" data-step="reflect">
              <div className="lesson-warmup lesson-warmup-reflect">
                <div className="lesson-mascot-box" aria-hidden="true">
                  <Mascot className="lesson-mascot" />
                </div>
                <div className="stack" style={{ gap: "0.2rem" }}>
                  <strong className="lesson-warmup-title">
                    {es ? "Piensa en voz alta" : "Think out loud"}
                  </strong>
                  <p className="small muted">
                    {es
                      ? "No busques las palabras perfectas. Escribe lo que entendiste."
                      : "Do not look for perfect words. Write what you understood."}
                  </p>
                </div>
              </div>
              <ol className="prose stack" style={{ paddingLeft: "1.2rem", gap: "0.35rem" }}>
                {milestone.reflection.map((question, index) => (
                  <li key={index} className="small">{pick(question, lang)}</li>
                ))}
              </ol>
              <div className="field">
                <label className="label" htmlFor="reflection">{t(lang, "lesson.answer")}</label>
                <textarea
                  className="textarea"
                  id="reflection"
                  rows={4}
                  value={reflection}
                  onChange={(event) => setReflection(event.target.value)}
                  placeholder={t(lang, "lesson.reflectionPlaceholder")}
                  aria-describedby="reflection-hint"
                />
                <p className="hint" id="reflection-hint">
                  {reflectionOk
                    ? es ? "Suficiente para guardar." : "Long enough to save."
                    : es ? "Escribe al menos una frase completa." : "Write at least one full sentence."}
                </p>
              </div>
              <div className="row">
                <button
                  className="btn btn-primary"
                  type="button"
                  onClick={async () => await save(true)}
                  disabled={status === "saving" || !reflectionOk || (!allPassed && !completed)}
                >
                  {status === "saving" ? t(lang, "common.saving") : t(lang, "lesson.advance")}
                </button>
                <button className="btn btn-quiet" type="button" onClick={async () => await save(false)} disabled={status === "saving"}>
                  {es ? "Guardar y seguir después" : "Save and continue later"}
                </button>
              </div>
              {!allPassed && !completed ? (
                <p className="small muted">
                  {es
                    ? "Primero deben pasar todas las pruebas del hito. Puedes volver a «Construye algo» o revisar tus comentarios."
                    : "All milestone checks must pass first. You can go back to “Build something” or review your feedback."}
                </p>
              ) : null}
            </section>
          ) : null}

          {step === "complete" ? (
            <section className="lesson-step-card lesson-step-complete stack" data-step="complete">
              {completed ? (
                <>
                  <div className="complete-hero">
                    <Mascot className="complete-mascot" mood="wink" />
                    <div className="complete-art" aria-hidden="true">
                      <StepArt step="complete" />
                    </div>
                    <div className="stack" style={{ gap: "0.3rem" }}>
                      <p className="eyebrow">{es ? "¡Lo lograste!" : "You did it!"}</p>
                      <h3 style={{ fontSize: "1.45rem" }}>
                        {es ? "Hito completado." : "Milestone completed."}
                      </h3>
                      <p className="small muted">
                        {es
                          ? "Tu trabajo y tu reflexión están guardados. Esto es evidencia real de lo que puedes hacer."
                          : "Your work and reflection are saved. This is real evidence of what you can do."}
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="eyebrow" style={{ marginBottom: "0.4rem" }}>
                      {es ? "Habilidades demostradas" : "Skills demonstrated"}
                    </p>
                    <div className="row" style={{ gap: "0.4rem" }}>
                      {milestone.skills.map((skillId) => (
                        <span className="badge badge-ok" key={skillId}>
                          {pick(skillLabel(skillId), lang)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="banner banner-ok">
                    {es
                      ? `Evidencia guardada: ${pick(milestone.title, lang)} · ${milestone.minutes} min · reflexión incluida.`
                      : `Saved evidence: ${pick(milestone.title, lang)} · ${milestone.minutes} min · reflection included.`}
                  </div>
                  <div className="evidence-suggest stack">
                    <p className="eyebrow">{es ? "Sugerencia para tu portafolio" : "Suggestion for your portfolio"}</p>
                    <p className="small muted">
                      {nextMilestoneId
                        ? es
                          ? "Guarda esta frase. Cuando termines el proyecto, úsala como base para tu reflexión en el portafolio."
                          : "Keep this sentence. When you finish the project, use it as the base for your portfolio reflection."
                        : es
                          ? "Terminaste el proyecto. Esta frase puede ser tu reflexión de portafolio; revísala y publícala cuando quieras."
                          : "You finished the project. This sentence can be your portfolio reflection; edit it and publish it when you are ready."
                      }
                    </p>
                    <blockquote className="pull-quote">
                      {reflection.trim() || pick(milestone.building, lang)}
                    </blockquote>
                    <div className="evidence-suggest-actions">
                      <button className="btn btn-sm btn-quiet" type="button" onClick={copyEvidence}>
                        {copiedEvidence
                          ? es ? "Texto copiado" : "Text copied"
                          : es ? "Copiar sugerencia" : "Copy suggestion"}
                      </button>
                      <Link className="btn btn-sm btn-quiet" href="/portfolio">
                        {es ? "Abrir mi portafolio" : "Open my portfolio"}
                      </Link>
                    </div>
                  </div>
                  <p className="small muted">
                    {es
                      ? "Completar la lección no significa dominar el concepto. Tu mapa de conocimiento sube con práctica, explicación, proyecto y repaso. "
                      : "Completing the lesson is not concept mastery. Your knowledge map rises with practice, explanation, a project and review. "}
                    <Link href="/knowledge" style={{ color: "var(--forest)", fontWeight: 600 }}>
                      {es ? "Ver mi mapa de conocimiento" : "See my knowledge map"} →
                    </Link>
                  </p>
                  <div className="row">
                    {nextMilestoneId ? (
                      <Link className="btn btn-primary" href={`/learn/${pathId}/${nextMilestoneId}`}>
                        {es ? "Siguiente:" : "Next:"} {nextMilestoneTitle} <ArrowRight size={16} aria-hidden="true" />
                      </Link>
                    ) : (
                      <Link className="btn btn-primary" href="/portfolio">
                        {es ? "Añadir al portafolio" : "Add to portfolio"}
                      </Link>
                    )}
                    <Link className="btn btn-quiet" href={`/paths/${pathId}`}>
                      {es ? "Volver a la ruta" : "Back to path"}
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <p className="small muted">
                    {es
                      ? "Completa la reflexión y pasa las pruebas para terminar este hito."
                      : "Complete the reflection and pass the checks to finish this milestone."}
                  </p>
                  <div className="row">
                    <button className="btn btn-primary" type="button" onClick={() => goToStep("reflect")}>
                      {es ? "Ir a la reflexión" : "Go to reflection"}
                    </button>
                    <button className="btn btn-quiet" type="button" onClick={() => goToStep("build")}>
                      {es ? "Volver a construir" : "Back to build"}
                    </button>
                  </div>
                </>
              )}
            </section>
          ) : null}

          <div className="row lesson-foot-nav">
            <Link className="btn btn-sm btn-quiet" href={`/paths/${pathId}`}>
              ← {t(lang, "common.back")}
            </Link>
            <Link className="btn btn-sm btn-quiet" href={`/workspace/${projectId}`}>
              {t(lang, "project.workspace")}
            </Link>
            <Link className="btn btn-sm btn-quiet" href={`/tutor?milestone=${milestone.id}`}>
              {t(lang, "nav.tutor")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
