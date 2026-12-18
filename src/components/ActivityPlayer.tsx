"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, ChevronRight, Circle } from "lucide-react";
import type { Activity } from "@/content/types";
import type { Lang, Localized } from "@/lib/i18n";

function loc(value: Localized | undefined, lang: Lang): string {
  if (!value) return "";
  return lang === "es" && value.es ? value.es : value.en;
}

function scrambledIndices(count: number, seed: string): number[] {
  const indices = Array.from({ length: count }, (_, index) => index);
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 9973;
  indices.sort((a, b) => ((a * 37 + hash) % 101) - ((b * 37 + hash) % 101));
  if (indices.every((value, index) => value === index)) indices.reverse();
  return indices;
}

function initialAnswer(activity: Activity): unknown {
  switch (activity.type) {
    case "ordering":
      return scrambledIndices(activity.items.length, activity.id);
    case "matching":
      return activity.pairs.map(() => -1);
    case "fill_blanks":
      return activity.blanks.map(() => "");
    case "code_execution":
      return activity.starter;
    case "writing_submission":
    case "reflection":
    case "short_answer":
    case "data_interpretation":
      return "";
    default:
      return null;
  }
}

/**
 * OpenlearnContentCore activity player. Covers all activity types except
 * project submission (handled in the project workspace). The server validates
 * every submitted answer before it becomes practice evidence.
 */
export function ActivityPlayer({
  milestoneId,
  activities,
  lang,
  onResult,
}: {
  milestoneId: string;
  activities: Activity[];
  lang: Lang;
  onResult?: (activityId: string, passed: boolean) => void;
}) {
  const es = lang === "es";
  const playable = useMemo(
    () => activities.filter((activity) => activity.type !== "project_submission"),
    [activities],
  );
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>(() =>
    Object.fromEntries(playable.map((activity) => [activity.id, initialAnswer(activity)])),
  );
  const [results, setResults] = useState<Record<string, { passed: boolean; explanation: string }>>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activity = playable[index];
  if (!activity) return null;
  const answer = answers[activity.id];
  const result = results[activity.id];

  function setAnswer(value: unknown) {
    setAnswers((current) => ({ ...current, [activity.id]: value }));
    setError(null);
  }

  async function check() {
    if (!activity || pending) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ milestoneId, activityId: activity.id, answer }),
      });
      const data = (await response.json()) as { passed?: boolean; explanation?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? (es ? "No se pudo comprobar la respuesta." : "Could not check the answer."));
        setPending(false);
        return;
      }
      setResults((current) => ({
        ...current,
        [activity.id]: { passed: Boolean(data.passed), explanation: data.explanation ?? loc(activity.explanation, lang) },
      }));
      onResult?.(activity.id, Boolean(data.passed));
    } catch {
      setError(
        es
          ? "Sin conexión. La práctica necesita conexión para guardar evidencia."
          : "No connection. Practice needs a connection to save evidence.",
      );
    } finally {
      setPending(false);
    }
  }

  function moveOrder(from: number, direction: -1 | 1) {
    const order = Array.isArray(answer) ? [...(answer as number[])] : [];
    const to = from + direction;
    if (to < 0 || to >= order.length) return;
    [order[from], order[to]] = [order[to], order[from]];
    setAnswer(order);
  }

  const hasAnswer = (() => {
    if (answer === null || answer === undefined) return false;
    if (typeof answer === "string") return answer.trim().length > 0;
    if (Array.isArray(answer)) {
      if (activity.type === "matching") return answer.every((value) => Number(value) >= 0);
      if (activity.type === "fill_blanks") return answer.every((value) => String(value).trim().length > 0);
      return answer.length > 0;
    }
    return true;
  })();

  return (
    <div className="activity-card">
      <div className="activity-head">
        <div>
          <p className="eyebrow">
            {es ? "Práctica corta" : "Quick practice"} · {index + 1}/{playable.length}
          </p>
          <span className="tiny muted">
            {es ? "Evidencia de práctica, no una nota final" : "Practice evidence, not a final grade"}
          </span>
        </div>
        <div className="activity-dots" aria-hidden="true">
          {playable.map((item, dotIndex) => (
            <span
              key={item.id}
              className="activity-dot"
              data-state={
                results[item.id]?.passed
                  ? "pass"
                  : results[item.id]
                    ? "retry"
                    : dotIndex === index
                      ? "now"
                      : "todo"
              }
            />
          ))}
        </div>
      </div>

      <p className="activity-prompt">{loc(activity.prompt, lang)}</p>

      {activity.type === "multiple_choice" ? (
        <div className="activity-options" role="radiogroup" aria-label={loc(activity.prompt, lang)}>
          {activity.options.map((option, optionIndex) => (
            <label key={optionIndex}>
              <input
                type="radio"
                name={`${activity.id}-${optionIndex}`}
                checked={answer === optionIndex}
                onChange={() => setAnswer(optionIndex)}
                disabled={Boolean(result)}
              />
              <span>{loc(option, lang)}</span>
            </label>
          ))}
        </div>
      ) : null}

      {activity.type === "scenario_decision" ? (
        <>
          <p className="small">{loc(activity.scenario, lang)}</p>
          <div className="activity-options" role="radiogroup" aria-label={loc(activity.prompt, lang)}>
            {activity.options.map((option, optionIndex) => (
              <label key={optionIndex}>
                <input
                  type="radio"
                  name={`${activity.id}-${optionIndex}`}
                  checked={answer === optionIndex}
                  onChange={() => setAnswer(optionIndex)}
                  disabled={Boolean(result)}
                />
                <span>{loc(option.label, lang)}</span>
              </label>
            ))}
          </div>
        </>
      ) : null}

      {activity.type === "short_answer" || activity.type === "data_interpretation" ? (
        <div className="stack" style={{ gap: "0.45rem" }}>
          {activity.type === "data_interpretation" ? (
            <pre className="code" tabIndex={0}>{activity.data}</pre>
          ) : null}
          <label className="label" htmlFor={`activity-${activity.id}`}>
            {es ? "Tu respuesta" : "Your answer"}
          </label>
          <input
            className="input"
            id={`activity-${activity.id}`}
            value={String(answer ?? "")}
            onChange={(event) => setAnswer(event.target.value)}
            disabled={Boolean(result)}
            autoComplete="off"
          />
        </div>
      ) : null}

      {activity.type === "calculation" ? (
        <div className="field" style={{ maxWidth: "16rem" }}>
          <label className="label" htmlFor={`activity-${activity.id}`}>
            {es ? "Resultado" : "Result"}
          </label>
          <input
            className="input"
            id={`activity-${activity.id}`}
            type="number"
            inputMode="decimal"
            step="any"
            value={String(answer ?? "")}
            onChange={(event) => setAnswer(event.target.value)}
            disabled={Boolean(result)}
          />
        </div>
      ) : null}

      {activity.type === "ordering" ? (
        <div className="stack" style={{ gap: "0.4rem" }}>
          {(Array.isArray(answer) ? (answer as number[]) : []).map((itemIndex, position, order) => (
            <div className="order-item" key={itemIndex}>
              <span className="mono" style={{ minWidth: "1.4rem" }}>{position + 1}</span>
              <span className="small" style={{ flex: 1 }}>{loc(activity.items[itemIndex], lang)}</span>
              <button
                type="button"
                className="btn btn-sm btn-quiet"
                onClick={() => moveOrder(position, -1)}
                disabled={position === 0 || Boolean(result)}
                aria-label={es ? `Subir: ${loc(activity.items[itemIndex], lang)}` : `Move up: ${loc(activity.items[itemIndex], lang)}`}
              >
                <ArrowUp size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn btn-sm btn-quiet"
                onClick={() => moveOrder(position, 1)}
                disabled={position === order.length - 1 || Boolean(result)}
                aria-label={es ? `Bajar: ${loc(activity.items[itemIndex], lang)}` : `Move down: ${loc(activity.items[itemIndex], lang)}`}
              >
                <ArrowDown size={14} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {activity.type === "matching" ? (
        <div className="match-grid">
          {activity.pairs.map((pair, leftIndex) => {
            const rightOrder = scrambledIndices(activity.pairs.length, `${activity.id}-${leftIndex}`);
            return (
              <div className="match-row" key={leftIndex}>
                <span className="small">{loc(pair.left, lang)}</span>
                <select
                  className="select"
                  aria-label={es ? `Relaciona: ${loc(pair.left, lang)}` : `Match: ${loc(pair.left, lang)}`}
                  value={Array.isArray(answer) ? Number((answer as number[])[leftIndex] ?? -1) : -1}
                  disabled={Boolean(result)}
                  onChange={(event) => {
                    const current = Array.isArray(answer) ? [...(answer as number[])] : activity.pairs.map(() => -1);
                    current[leftIndex] = Number(event.target.value);
                    setAnswer(current);
                  }}
                >
                  <option value={-1}>{es ? "Elige…" : "Choose…"}</option>
                  {rightOrder.map((rightIndex) => (
                    <option key={rightIndex} value={rightIndex}>
                      {loc(activity.pairs[rightIndex].right, lang)}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      ) : null}

      {activity.type === "fill_blanks" ? (
        <div className="stack" style={{ gap: "0.5rem" }}>
          <p className="small">{activity.prompt[lang] ?? activity.prompt.en}</p>
          <div className="row" style={{ gap: "0.35rem" }}>
            {activity.template.split(/\[[^\]]*\]|_{3,}/g).map((part, partIndex, parts) => {
              const blankIndex = partIndex;
              return (
                <span key={partIndex} className="row" style={{ gap: "0.35rem" }}>
                  {part ? <span className="small" style={{ whiteSpace: "pre-wrap" }}>{part}</span> : null}
                  {partIndex < parts.length - 1 ? (
                    <input
                      className="input blank-input"
                      aria-label={`${es ? "Espacio" : "Blank"} ${blankIndex + 1}`}
                      value={Array.isArray(answer) ? String((answer as string[])[blankIndex] ?? "") : ""}
                      disabled={Boolean(result)}
                      onChange={(event) => {
                        const current = Array.isArray(answer) ? [...(answer as string[])] : activity.blanks.map(() => "");
                        current[blankIndex] = event.target.value;
                        setAnswer(current);
                      }}
                    />
                  ) : null}
                </span>
              );
            })}
          </div>
        </div>
      ) : null}

      {activity.type === "writing_submission" || activity.type === "reflection" ? (
        <div className="field">
          <label className="label" htmlFor={`activity-${activity.id}`}>
            {es ? "Escribe tu respuesta" : "Write your answer"}
          </label>
          <textarea
            className="textarea"
            id={`activity-${activity.id}`}
            rows={4}
            value={String(answer ?? "")}
            onChange={(event) => setAnswer(event.target.value)}
            disabled={Boolean(result)}
          />
          <p className="hint">
            {es
              ? `Mínimo ${activity.minWords} palabras. La comprobación automática solo revisa extensión; no juzga tu punto de vista.`
              : `At least ${activity.minWords} words. The automatic check only looks at length; it does not judge your viewpoint.`}
          </p>
          {activity.type === "writing_submission" ? (
            <ul className="small muted" style={{ paddingLeft: "1.1rem" }}>
              {activity.criteria.map((criterion, criterionIndex) => (
                <li key={criterionIndex}>{loc(criterion, lang)}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {activity.type === "code_execution" ? (
        <div className="field">
          <label className="label" htmlFor={`activity-${activity.id}`}>
            {es ? "Tu código" : "Your code"}
          </label>
          <textarea
            className="editor"
            id={`activity-${activity.id}`}
            spellCheck={false}
            value={String(answer ?? "")}
            onChange={(event) => setAnswer(event.target.value)}
            disabled={Boolean(result)}
          />
          <p className="hint">
            {activity.language === "python"
              ? es
                ? "La comprobación revisa la estructura del código. Ejecútalo en tu dispositivo para ver el resultado."
                : "The check reviews code structure. Run it on your device to see the output."
              : es
                ? "La comprobación revisa la estructura del código."
                : "The check reviews code structure."}
          </p>
        </div>
      ) : null}

      {result ? (
        <div className={`activity-result ${result.passed ? "activity-result-pass" : "activity-result-retry"}`} role="status">
          <p className="activity-result-title row" style={{ gap: "0.45rem" }}>
            {result.passed ? (
              <CheckCircle2 size={19} aria-hidden="true" />
            ) : (
              <Circle size={19} aria-hidden="true" />
            )}
            {result.passed
              ? es ? "¡Sí! Lo lograste." : "Yes! You got it."
              : es ? "Casi. Prueba otra vez." : "Almost. Try once more."}
          </p>
          <p className="small">{result.explanation}</p>
          {activity.type === "scenario_decision" && typeof answer === "number" && activity.options[answer] ? (
            <p className="small muted">{loc(activity.options[answer].feedback, lang)}</p>
          ) : null}
        </div>
      ) : null}

      {error ? <p className="banner banner-danger" role="alert">{error}</p> : null}

      <div className="row">
        {!result ? (
          <button className="btn btn-primary btn-sm" type="button" onClick={check} disabled={pending || !hasAnswer}>
            {pending ? (es ? "Comprobando…" : "Checking…") : es ? "Comprobar respuesta" : "Check answer"}
          </button>
        ) : index < playable.length - 1 ? (
          <button className="btn btn-primary btn-sm" type="button" onClick={() => setIndex((value) => value + 1)}>
            {es ? "Siguiente práctica" : "Next practice"} <ChevronRight size={15} aria-hidden="true" />
          </button>
        ) : (
          <span className="tiny muted">
            {es ? "Terminaste las prácticas de este hito." : "You finished the practice for this milestone."}
          </span>
        )}
        {result && !result.passed ? (
          <button
            className="btn btn-quiet btn-sm"
            type="button"
            onClick={() => {
              setResults((current) => {
                const next = { ...current };
                delete next[activity.id];
                return next;
              });
              setAnswer(initialAnswer(activity));
            }}
          >
            {es ? "Intentar otra vez" : "Try again"}
          </button>
        ) : null}
        {index < playable.length - 1 && result ? (
          <button className="btn btn-quiet btn-sm" type="button" onClick={() => setIndex((value) => value + 1)}>
            {es ? "Siguiente" : "Next"}
          </button>
        ) : null}
      </div>

    </div>
  );
}
