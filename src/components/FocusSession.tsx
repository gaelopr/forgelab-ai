"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Pause, Play, RotateCcw, Clock } from "lucide-react";
import type { Lang } from "@/lib/i18n";

const STORAGE_KEY = "openlearn.focus-session";

interface SavedSession {
  duration: number;
  customMinutes: number;
  objective: string;
  remaining: number;
}

function formatTime(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function FocusSession({ lang }: { lang: Lang }) {
  const es = lang === "es";
  const [duration, setDuration] = useState(10);
  const [customMinutes, setCustomMinutes] = useState(15);
  const [objective, setObjective] = useState("");
  const [remaining, setRemaining] = useState(600);
  const [phase, setPhase] = useState<"setup" | "running" | "paused" | "done">("setup");
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [finished, setFinished] = useState({ minutes: 0, objective: "" });
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const totalSeconds = useMemo(
    () => (duration === 0 ? Math.max(1, customMinutes) * 60 : duration * 60),
    [duration, customMinutes],
  );

  useEffect(() => {
    if (phase !== "running" || endsAt === null) return;
    intervalRef.current = setInterval(() => {
      const left = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        setPhase("done");
        setEndsAt(null);
        setFinished({ minutes: Math.max(1, Math.round(totalSeconds / 60)), objective });
      }
    }, 500);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [phase, endsAt, totalSeconds, objective]);

  function chooseDuration(value: number) {
    setDuration(value);
    if (value !== 0) setRemaining(value * 60);
  }

  function start() {
    const seconds = duration === 0 ? Math.max(1, customMinutes) * 60 : duration * 60;
    setRemaining(seconds);
    setEndsAt(Date.now() + seconds * 1000);
    setPhase("running");
    setSavedNotice(null);
  }

  function pause() {
    if (phase !== "running" || endsAt === null) return;
    const left = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
    setRemaining(left);
    setEndsAt(null);
    setPhase("paused");
    setSavedNotice(es ? "Sesión guardada en este dispositivo. Puedes volver luego." : "Session saved on this device. You can come back later.");
  }

  function resume() {
    setEndsAt(Date.now() + remaining * 1000);
    setPhase("running");
  }

  function finishNow() {
    const spent = Math.max(1, Math.round((totalSeconds - remaining) / 60));
    setFinished({ minutes: spent, objective });
    setPhase("done");
    setEndsAt(null);
    setRemaining(0);
  }

  function reset() {
    setPhase("setup");
    setRemaining(duration === 0 ? Math.max(1, customMinutes) * 60 : duration * 60);
    setEndsAt(null);
    setFinished({ minutes: 0, objective: "" });
    setSavedNotice(null);
  }

  function saveLocal() {
    const seconds = phase === "running" && endsAt !== null ? Math.max(0, Math.round((endsAt - Date.now()) / 1000)) : remaining;
    const payload: SavedSession = { duration, customMinutes, objective, remaining: seconds };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      setSavedNotice(es ? "Progreso guardado en este dispositivo." : "Progress saved on this device.");
    } catch {
      setSavedNotice(es ? "No se pudo guardar en este dispositivo." : "Could not save on this device.");
    }
  }

  function loadLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        setSavedNotice(es ? "No hay una sesión guardada." : "There is no saved session.");
        return;
      }
      const data = JSON.parse(raw) as Partial<SavedSession>;
      const nextDuration = [10, 20, 30, 0].includes(Number(data.duration)) ? Number(data.duration) : 10;
      const nextCustom = Number(data.customMinutes) > 0 ? Number(data.customMinutes) : 15;
      const savedRemaining = Number(data.remaining) > 0 ? Number(data.remaining) : nextDuration === 0 ? nextCustom * 60 : nextDuration * 60;
      setDuration(nextDuration);
      setCustomMinutes(nextCustom);
      setObjective(typeof data.objective === "string" ? data.objective : "");
      setRemaining(savedRemaining);
      setPhase("paused");
      setEndsAt(null);
      setSavedNotice(es ? "Sesión recuperada. Pulsa Reanudar para seguir." : "Session restored. Press Resume to continue.");
    } catch {
      setSavedNotice(es ? "No se pudo leer la sesión guardada." : "Could not read the saved session.");
    }
  }

  if (phase === "setup") {
    return (
      <section className="focus-card stack">
        <div className="row" style={{ gap: "0.5rem" }}>
          <Clock size={20} aria-hidden="true" style={{ color: "var(--forest)" }} />
          <h2 style={{ fontSize: "1.35rem" }}>{es ? "Sesión de estudio" : "Focus session"}</h2>
        </div>
        <p className="small muted">
          {es
            ? "Elige un tiempo realista. No hay rachas ni castigos si te detienes."
            : "Choose a realistic time. There are no streaks or penalties if you stop."}
        </p>

        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="label" style={{ marginBottom: "0.5rem" }}>
            {es ? "¿Cuánto tiempo tienes?" : "How much time do you have?"}
          </legend>
          <div className="filter-chips" role="group" aria-label={es ? "Duración de la sesión" : "Session duration"}>
            {[10, 20, 30].map((value) => (
              <button
                key={value}
                type="button"
                className="filter-chip"
                aria-pressed={duration === value}
                onClick={() => chooseDuration(value)}
              >
                {value} {es ? "min" : "min"}
              </button>
            ))}
            <button
              type="button"
              className="filter-chip"
              aria-pressed={duration === 0}
              onClick={() => chooseDuration(0)}
            >
              {es ? "Personalizado" : "Custom"}
            </button>
          </div>
        </fieldset>

        {duration === 0 ? (
          <div className="field" style={{ maxWidth: "14rem" }}>
            <label className="label" htmlFor="focus-custom">
              {es ? "Minutos personalizados" : "Custom minutes"}
            </label>
            <input
              className="input"
              id="focus-custom"
              type="number"
              min={5}
              max={180}
              value={customMinutes}
              onChange={(event) => {
                const next = Math.min(180, Math.max(5, Number(event.target.value) || 5));
                setCustomMinutes(next);
                setRemaining(next * 60);
              }}
            />
          </div>
        ) : null}

        <div className="field">
          <label className="label" htmlFor="focus-objective">
            {es ? "¿Qué quieres lograr en esta sesión?" : "What do you want to achieve in this session?"}
          </label>
          <input
            className="input"
            id="focus-objective"
            type="text"
            value={objective}
            maxLength={160}
            onChange={(event) => setObjective(event.target.value)}
            placeholder={es ? "Ejemplo: entender el problema" : "Example: understand the problem"}
          />
        </div>

        {savedNotice ? <p className="banner" role="status">{savedNotice}</p> : null}

        <div className="row" style={{ flexWrap: "wrap" }}>
          <button type="button" className="btn btn-primary" onClick={start}>
            <Play size={16} aria-hidden="true" /> {es ? "Empezar" : "Start"}
          </button>
          <button type="button" className="btn btn-quiet" onClick={loadLocal}>
            {es ? "Recuperar sesión guardada" : "Resume a saved session"}
          </button>
        </div>
      </section>
    );
  }

  if (phase === "done") {
    return (
      <section className="focus-card stack" role="status">
        <p className="eyebrow">{es ? "Resumen de la sesión" : "Session summary"}</p>
        <h2 style={{ fontSize: "1.5rem" }}>{es ? "Buen trabajo por aparecer." : "Good work for showing up."}</h2>
        <p className="prose">
          {es
            ? `Dedicaste ${finished.minutes} ${finished.minutes === 1 ? "minuto" : "minutos"} a aprender. Si volviste después de una pausa, eso también cuenta.`
            : `You spent ${finished.minutes} ${finished.minutes === 1 ? "minute" : "minutes"} learning. If you came back after a break, that counts too.`}
        </p>
        <div className="banner">
          <strong>{es ? "Objetivo" : "Objective"}: </strong>
          {finished.objective.trim() || (es ? "Sin objetivo escrito" : "No written objective")}
        </div>
        <div className="row" style={{ flexWrap: "wrap" }}>
          <button type="button" className="btn btn-primary" onClick={reset}>
            <RotateCcw size={16} aria-hidden="true" /> {es ? "Nueva sesión" : "New session"}
          </button>
          <Link className="btn btn-quiet" href="/dashboard">
            {es ? "Volver al inicio" : "Back to home"}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="focus-card stack">
      <p className="eyebrow">{phase === "running" ? (es ? "En curso" : "In progress") : es ? "En pausa" : "Paused"}</p>
      <p className="focus-timer" role="timer" aria-label={es ? "Tiempo restante" : "Time remaining"}>
        {formatTime(remaining)}
      </p>
      {objective.trim() ? (
        <p className="prose">
          <strong>{es ? "Objetivo" : "Objective"}:</strong> {objective}
        </p>
      ) : null}
      {savedNotice ? <p className="banner" role="status">{savedNotice}</p> : null}
      <div className="row" style={{ flexWrap: "wrap" }}>
        {phase === "running" ? (
          <button type="button" className="btn btn-primary" onClick={pause}>
            <Pause size={16} aria-hidden="true" /> {es ? "Pausar" : "Pause"}
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={resume}>
            <Play size={16} aria-hidden="true" /> {es ? "Reanudar" : "Resume"}
          </button>
        )}
        <button type="button" className="btn btn-quiet" onClick={saveLocal}>
          {es ? "Guardar y seguir después" : "Save and continue later"}
        </button>
        <button type="button" className="btn btn-quiet" onClick={finishNow}>
          {es ? "Terminar ahora" : "Finish now"}
        </button>
      </div>
    </section>
  );
}
