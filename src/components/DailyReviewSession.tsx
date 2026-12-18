"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Brain, CheckCircle2, Clock, RotateCcw } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { queueReview } from "@/lib/offline";

export interface ReviewCard {
  id: string;
  kind: "flashcard" | "application" | "explanation";
  prompt: string;
  reference: string;
  note?: string;
}

export interface ReviewQueueItem {
  itemId: string;
  pathId: string;
  pathTitle: string;
  milestoneId: string;
  milestoneTitle: string;
  minutes: number;
  overdue: boolean;
  cards: ReviewCard[];
}

type Grade = "again" | "hard" | "good" | "easy";

export function DailyReviewSession({
  lang,
  items,
  upcoming,
  remainingDue,
  totalDue,
  now,
}: {
  lang: Lang;
  items: ReviewQueueItem[];
  upcoming: { title: string; dueAt: number }[];
  remainingDue: number;
  totalDue: number;
  now: number;
}) {
  const es = lang === "es";
  const [activeItem, setActiveItem] = useState(0);
  const [cardIndex, setCardIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [draft, setDraft] = useState("");
  const [offlineSaved, setOfflineSaved] = useState(false);
  const [confidence, setConfidence] = useState(3);
  const [closeness, setCloseness] = useState<"yes" | "partly" | "no">("partly");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const [nextDueText, setNextDueText] = useState<string | null>(null);
  const [postponed, setPostponed] = useState(false);
  const [started, setStarted] = useState(false);

  const totalCards = useMemo(
    () => items.reduce((sum, item) => sum + item.cards.length, 0),
    [items],
  );
  const completedCardsBefore = useMemo(
    () =>
      items
        .slice(0, activeItem)
        .reduce((sum, item) => sum + item.cards.length, 0),
    [items, activeItem],
  );
  const item = items[activeItem];
  const card = item?.cards[cardIndex];
  const estimatedMinutes = Math.max(1, Math.round(totalCards * 1.5));
  const questionCount = totalCards;

  function formatDue(dueAt: number) {
    const days = Math.round((dueAt - now) / (1000 * 60 * 60 * 24));
    if (days <= 0) return es ? "hoy" : "today";
    if (days === 1) return es ? "mañana" : "tomorrow";
    return es ? `en ${days} días` : `in ${days} days`;
  }

  function advance(dueAt?: number) {
    if (!item) return;
    const isLastCard = cardIndex >= item.cards.length - 1;
    if (!isLastCard) {
      setCardIndex((value) => value + 1);
      setRevealed(false);
      setDraft("");
      return;
    }
    setCompletedCount((value) => value + 1);
    setNextDueText(dueAt ? formatDue(dueAt) : null);
    if (activeItem + 1 >= items.length) {
      setFinished(true);
    } else {
      setActiveItem((value) => value + 1);
      setCardIndex(0);
      setRevealed(false);
      setDraft("");
      setConfidence(3);
      setCloseness("partly");
    }
  }

  async function rate(grade: Grade) {
    if (!item || pending) return;
    setPending(true);
    setError(null);
    const correct = closeness === "yes" ? true : closeness === "no" ? false : null;
    try {
      const response = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: item.itemId,
          grade,
          confidence,
          correct,
        }),
      });
      const data = (await response.json()) as { dueAt?: number; error?: string };
      if (!response.ok) {
        setError(data.error ?? (es ? "No se pudo guardar el repaso." : "Could not save this review."));
        setPending(false);
        return;
      }
      advance(data.dueAt);
    } catch {
      try {
        await queueReview({ itemId: item.itemId, grade, confidence, correct });
        setOfflineSaved(true);
        advance(undefined);
      } catch {
        setError(
          es
            ? "Sin conexión y este navegador no pudo guardar el repaso. Intenta otra vez cuando vuelvas a estar en línea."
            : "No connection and this browser could not save the review. Try again when you are back online.",
        );
      }
    } finally {
      setPending(false);
    }
  }

  async function postpone() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "postpone" }),
      });
      if (!response.ok) throw new Error("failed");
      setPostponed(true);
    } catch {
      setError(es ? "No se pudo posponer. Intenta otra vez." : "Could not postpone. Try again.");
    } finally {
      setPending(false);
    }
  }

  if (!items.length) {
    return (
      <section className="review-card" aria-live="polite">
        <div className="row" style={{ gap: "0.5rem" }}>
          <CheckCircle2 size={22} aria-hidden="true" style={{ color: "var(--success)" }} />
          <p className="eyebrow">{es ? "Repaso diario" : "Daily review"}</p>
        </div>
        <h2 style={{ fontSize: "1.55rem" }}>
          {es ? "No tienes repasos pendientes hoy. Estás al día." : "No reviews due today. You're all caught up."}
        </h2>
        <p className="small muted">
          {es
            ? "Los repasos aparecen cuando completas un hito y pasa el tiempo. No hay rachas ni castigos si no vienes."
            : "Reviews appear after you complete a milestone and time passes. There are no streaks or penalties if you miss a day."}
        </p>
        {upcoming.length > 0 ? (
          <div className="stack" style={{ gap: "0.45rem" }}>
            <p className="eyebrow">{es ? "Próximos repasos" : "Coming up"}</p>
            <ul className="small muted" style={{ paddingLeft: "1.1rem", display: "grid", gap: "0.25rem" }}>
              {upcoming.slice(0, 5).map((entry, index) => (
                <li key={index}>
                  {entry.title} · {formatDue(entry.dueAt)}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="row">
          <Link className="btn btn-primary" href="/dashboard">
            {es ? "Volver al inicio" : "Back to home"}
          </Link>
          <Link className="btn btn-quiet" href="/learning">
            {es ? "Ver mis rutas" : "See my learning"}
          </Link>
        </div>
      </section>
    );
  }

  if (!started) {
    return (
      <section className="review-card">
        <div className="row" style={{ gap: "0.5rem" }}>
          <Brain size={22} aria-hidden="true" style={{ color: "var(--forest)" }} />
          <p className="eyebrow">{es ? "Repaso diario" : "Daily review"}</p>
        </div>
        <h2 style={{ fontSize: "1.6rem" }}>
          {es ? "Tu conocimiento necesita un poco de práctica." : "Your knowledge needs a little practice."}
        </h2>
        <p className="prose">
          {es
            ? "Recuerda sin mirar, comprueba con la referencia y dinos cómo te fue. Así ajustamos cuándo volver a preguntarte."
            : "Recall without looking, check against the reference and tell us how it went. That changes when we ask you again."}
        </p>
        <div className="row" style={{ gap: "0.5rem", flexWrap: "wrap" }}>
          <span className="badge"><Clock size={14} aria-hidden="true" /> {estimatedMinutes} {es ? "min aprox." : "min approx."}</span>
          <span className="badge">{questionCount} {es ? "preguntas" : "questions"}</span>
          <span className="badge">{items.length} {es ? "conceptos" : "concepts"}</span>
        </div>
        {totalDue > items.length ? (
          <p className="small muted">
            {es
              ? `Hay ${totalDue} conceptos pendientes. Esta sesión cubre ${items.length}; el resto aparecerá en la siguiente.`
              : `${totalDue} concepts are due. This session covers ${items.length}; the rest will appear next time.`}
          </p>
        ) : null}
        <p className="banner">
          {es
            ? "Un repaso toma entre 5 y 15 minutos. Puedes posponerlo sin penalización."
            : "A review takes about 5–15 minutes. You can postpone it without a penalty."}
        </p>
        {error ? <p className="banner banner-danger" role="alert">{error}</p> : null}
        <div className="row">
          <button className="btn btn-primary" type="button" onClick={() => setStarted(true)}>
            {es ? "Empezar repaso" : "Start review"} <ArrowRight size={16} aria-hidden="true" />
          </button>
          <button className="btn btn-quiet" type="button" onClick={postpone} disabled={pending}>
            {es ? "Posponer hasta mañana" : "Postpone to tomorrow"}
          </button>
          <Link className="btn btn-ghost" href="/dashboard">
            {es ? "Salir" : "Exit"}
          </Link>
        </div>
      </section>
    );
  }

  if (finished) {
    return (
      <section className="review-card" aria-live="polite">
        <div className="row" style={{ gap: "0.5rem" }}>
          <CheckCircle2 size={22} aria-hidden="true" style={{ color: "var(--success)" }} />
          <p className="eyebrow">{es ? "Sesión completada" : "Session complete"}</p>
        </div>
        <h2 style={{ fontSize: "1.6rem" }}>
          {es ? "Terminaste el repaso de hoy." : "You finished today's review."}
        </h2>
        <p className="small muted">
          {es
            ? `Repasaste ${completedCount} concepto${completedCount === 1 ? "" : "s"}. No es una nota: es práctica para recordar.`
            : `You reviewed ${completedCount} concept${completedCount === 1 ? "" : "s"}. This is not a grade: it is practice for remembering.`}
        </p>
        {nextDueText ? (
          <p className="banner">{es ? `Próximo repaso: ${nextDueText}.` : `Next review: ${nextDueText}.`}</p>
        ) : offlineSaved ? (
          <p className="banner banner-warn">
            {es
              ? "Sin conexión: tus respuestas se guardaron en este dispositivo y se sincronizarán al volver."
              : "Offline: your answers are saved on this device and will sync when you reconnect."}
          </p>
        ) : null}
        {remainingDue > 0 ? (
          <p className="small muted">
            {es ? `${remainingDue} conceptos siguen pendientes.` : `${remainingDue} concepts are still due.`}
          </p>
        ) : null}
        <div className="row">
          <Link className="btn btn-primary" href="/dashboard">
            {es ? "Volver al inicio" : "Back to home"}
          </Link>
          <Link className="btn btn-quiet" href="/knowledge">
            {es ? "Ver mi mapa de conocimiento" : "See my knowledge map"}
          </Link>
        </div>
      </section>
    );
  }

  if (postponed) {
    return (
      <section className="review-card" aria-live="polite">
        <h2 style={{ fontSize: "1.45rem" }}>
          {es ? "Repaso pospuesto hasta mañana." : "Review moved to tomorrow."}
        </h2>
        <p className="small muted">
          {es
            ? "No cambiamos tu progreso ni añadimos penalizaciones. Vuelve cuando tengas tiempo."
            : "We did not change your progress or add a penalty. Come back when you have time."}
        </p>
        <div className="row">
          <Link className="btn btn-primary" href="/dashboard">{es ? "Volver al inicio" : "Back to home"}</Link>
        </div>
      </section>
    );
  }

  if (!item || !card) return null;

  const cardNumber = completedCardsBefore + cardIndex + 1;

  return (
    <div className="review-shell stack">
      <div className="row-between">
        <p className="eyebrow">
          {es ? "Repaso" : "Review"} {String(cardNumber).padStart(2, "0")} / {String(totalCards).padStart(2, "0")}
        </p>
        <div className="row" style={{ gap: "0.35rem" }}>
          <span className="badge">{item.milestoneTitle}</span>
          <span className="tiny muted">{item.pathTitle}</span>
        </div>
      </div>
      <div className="diag-progress" aria-hidden="true">
        {Array.from({ length: totalCards }).map((_, index) => (
          <span key={index} data-done={index < completedCardsBefore + cardIndex ? "true" : "false"} />
        ))}
      </div>

      <section className="review-card">
        <div className="flashcard stack" style={{ gap: "0.55rem" }}>
          <p className="eyebrow">
            {card.kind === "flashcard"
              ? es ? "Tarjeta de memoria" : "Flashcard"
              : card.kind === "application"
                ? es ? "Aplicación" : "Application"
                : es ? "Explicación del concepto" : "Concept explanation"}
          </p>
          <h2 style={{ fontSize: "1.35rem" }}>{card.prompt}</h2>
          <p className="tiny muted">
            {es
              ? "Intenta recordarlo o responderlo antes de mirar la referencia."
              : "Try to recall or answer before you look at the reference."}
          </p>
        </div>

        <div className="field">
          <label className="label" htmlFor="review-answer">
            {es ? "Tu respuesta (opcional, se queda en este dispositivo)" : "Your answer (optional, stays on this device)"}
          </label>
          <textarea
            className="textarea"
            id="review-answer"
            rows={3}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={es ? "Escribe lo que recuerdas…" : "Write what you remember…"}
          />
        </div>

        {!revealed ? (
          <div className="row">
            <button className="btn btn-primary" type="button" onClick={() => setRevealed(true)}>
              {es ? "Mostrar referencia" : "Show reference"}
            </button>
            <span className="tiny muted">
              {es ? "No hay penalización por mirar." : "There is no penalty for looking."}
            </span>
          </div>
        ) : (
          <>
            <div className="banner stack" style={{ gap: "0.35rem" }}>
              <p className="eyebrow">{es ? "Referencia de la lección" : "Lesson reference"}</p>
              <p className="small" style={{ whiteSpace: "pre-wrap" }}>{card.reference}</p>
              {card.note ? <p className="tiny muted">{card.note}</p> : null}
            </div>

            <div className="form-section stack" style={{ padding: 0, border: 0 }}>
              <div className="two-col">
                <div className="field">
                  <label className="label" htmlFor="review-closeness">
                    {es ? "¿Qué tan cerca estuvo tu respuesta?" : "How close was your answer?"}
                  </label>
                  <select
                    className="select"
                    id="review-closeness"
                    value={closeness}
                    onChange={(event) => setCloseness(event.target.value as "yes" | "partly" | "no")}
                  >
                    <option value="yes">{es ? "Sí, la recordé bien" : "Yes, I recalled it well"}</option>
                    <option value="partly">{es ? "En parte" : "Partly"}</option>
                    <option value="no">{es ? "No, se me olvidó" : "No, I forgot it"}</option>
                  </select>
                </div>
                <div className="rating-row">
                  <label htmlFor="review-confidence">
                    {es ? "Confianza" : "Confidence"}: {confidence} / 5
                  </label>
                  <input
                    id="review-confidence"
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    value={confidence}
                    onChange={(event) => setConfidence(Number(event.target.value))}
                  />
                </div>
              </div>

              <p className="label">{es ? "¿Cómo te fue? Esto programa el próximo repaso." : "How did it go? This schedules the next review."}</p>
              <div className="grade-grid">
                <button className="grade-btn" type="button" onClick={async () => await rate("again")} disabled={pending}>
                  <strong>{es ? "Otra vez" : "Again"}</strong>
                  <span>{es ? "En 10 minutos" : "In 10 minutes"}</span>
                </button>
                <button className="grade-btn" type="button" onClick={async () => await rate("hard")} disabled={pending}>
                  <strong>{es ? "Difícil" : "Hard"}</strong>
                  <span>{es ? "Antes que lo normal" : "Sooner than usual"}</span>
                </button>
                <button className="grade-btn" type="button" onClick={async () => await rate("good")} disabled={pending}>
                  <strong>{es ? "Bien" : "Good"}</strong>
                  <span>{es ? "Intervalo normal" : "Normal interval"}</span>
                </button>
                <button className="grade-btn" type="button" onClick={async () => await rate("easy")} disabled={pending}>
                  <strong>{es ? "Fácil" : "Easy"}</strong>
                  <span>{es ? "Más tiempo" : "Longer interval"}</span>
                </button>
              </div>
              <p className="tiny muted">
                {es
                  ? "Los intervalos son sugerencias de estudio, no valores óptimos universales."
                  : "Intervals are study suggestions, not universal optimal values."}
              </p>
            </div>
          </>
        )}

        {error ? <p className="banner banner-danger" role="alert">{error}</p> : null}

        <div className="row">
          <button className="btn btn-sm btn-ghost" type="button" onClick={postpone} disabled={pending}>
            <RotateCcw size={14} aria-hidden="true" /> {es ? "Posponer todo hasta mañana" : "Postpone all to tomorrow"}
          </button>
        </div>
      </section>
    </div>
  );
}
