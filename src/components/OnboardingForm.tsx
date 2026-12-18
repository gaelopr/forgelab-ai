"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function OnboardingForm({ lang }: { lang: "en" | "es" }) {
  const router = useRouter();
  const es = lang === "es";
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lowBandwidth, setLowBandwidth] = useState(false);

  const goals = [
    { value: "english", label: es ? "Aprender inglés para el trabajo" : "Learn English for work" },
    { value: "finance", label: es ? "Manejar mejor mi dinero" : "Manage my money better" },
    { value: "business", label: es ? "Empezar un negocio pequeño" : "Start a small business" },
    { value: "math", label: es ? "Entender matemáticas desde cero" : "Understand maths from zero" },
    { value: "science", label: es ? "Aprender ciencia" : "Learn science" },
    { value: "programming", label: es ? "Aprender programación" : "Learn programming" },
    { value: "digital", label: es ? "Mejorar mis habilidades digitales" : "Improve my digital skills" },
    { value: "ai", label: es ? "Entender la inteligencia artificial" : "Understand artificial intelligence" },
    { value: "job", label: es ? "Conseguir un trabajo mejor" : "Get a better job" },
    { value: "school", label: es ? "Volver a estudiar" : "Return to study" },
    { value: "health", label: es ? "Salud y bienestar" : "Health and wellbeing" },
    { value: "agriculture", label: es ? "Agricultura" : "Agriculture" },
    { value: "trade", label: es ? "Oficios y habilidades prácticas" : "Trades and practical skills" },
    { value: "art", label: es ? "Arte y expresión" : "Art and expression" },
  ];

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goal: form.get("goal") || null,
          experience: form.get("experience") || null,
          connectivity: form.get("connectivity") || null,
          minutesPerDay: Number(form.get("minutesPerDay") ?? 30),
          contentLang: form.get("contentLang"),
          uiLang: form.get("uiLang"),
          aiLang: form.get("aiLang"),
          lowBandwidth,
        }),
      });
      const data = (await response.json()) as { redirect?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? (es ? "No pudimos guardar tus respuestas." : "Could not save your answers."));
        setPending(false);
        return;
      }
      router.push(data.redirect ?? "/dashboard");
      router.refresh();
    } catch {
      setError(
        es
          ? "Sin conexión. Intenta de nuevo cuando vuelvas a estar en línea."
          : "No connection. Try again when you are back online.",
      );
      setPending(false);
    }
  }

  return (
    <form className="stack-lg" onSubmit={submit}>
      {error ? <p className="banner banner-danger" role="alert">{error}</p> : null}

      <fieldset className="form-section">
        <legend className="form-legend">
          <span>01</span> {es ? "¿Qué te gustaría aprender?" : "What would you like to learn?"}
        </legend>
        <p className="small muted" style={{ marginBottom: "0.8rem" }}>
          {es
            ? "Elige una opción. Puedes cambiar de ruta cuando quieras."
            : "Choose one option. You can change paths at any time."}
        </p>
        <div className="choice-grid">
          {goals.map((option) => (
            <label className="choice-card" key={option.value}>
              <input type="radio" name="goal" value={option.value} />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <section className="form-section">
        <h2 className="form-legend">
          <span>02</span> {es ? "¿Cuál es tu experiencia actual?" : "What is your current experience?"}
        </h2>
        <div className="field">
          <label className="label" htmlFor="experience">
            {es ? "Experiencia" : "Experience"}
          </label>
          <select className="select" id="experience" name="experience" defaultValue="none">
            <option value="none">{es ? "Empiezo desde cero" : "Starting from zero"}</option>
            <option value="some">{es ? "He probado un poco" : "I have tried a little"}</option>
            <option value="confident">{es ? "Me siento con confianza" : "I feel confident"}</option>
          </select>
        </div>
      </section>

      <section className="form-section stack">
        <h2 className="form-legend">
          <span>03</span> {es ? "¿Cuánto tiempo puedes dedicar de verdad?" : "How much time can you realistically give?"}
        </h2>
        <div className="two-col">
          <div className="field">
            <label className="label" htmlFor="minutesPerDay">
              {es ? "Tiempo al día" : "Time per day"}
            </label>
            <select className="select" id="minutesPerDay" name="minutesPerDay" defaultValue="30">
              <option value="15">15 {es ? "minutos" : "minutes"}</option>
              <option value="30">30 {es ? "minutos" : "minutes"}</option>
              <option value="45">45 {es ? "minutos" : "minutes"}</option>
              <option value="60">1 {es ? "hora" : "hour"}</option>
              <option value="120">2 {es ? "horas" : "hours"}</option>
            </select>
            <p className="hint">
              {es ? "Un poco cada semana es mejor que mucho un solo día." : "A little each week is better than a lot in one day."}
            </p>
          </div>
          <div className="field">
            <label className="label" htmlFor="connectivity">
              {es ? "¿Tienes internet confiable?" : "Do you have reliable internet?"}
            </label>
            <select className="select" id="connectivity" name="connectivity" defaultValue="limited">
              <option value="reliable">{es ? "Sí, casi siempre" : "Yes, mostly"}</option>
              <option value="limited">{es ? "A veces es lenta o limitada" : "Sometimes slow or limited"}</option>
              <option value="offline">{es ? "Casi nunca tengo internet" : "I rarely have internet"}</option>
            </select>
            <p className="hint">
              {es ? "Si es limitada, activamos el modo de pocos datos." : "If it is limited, we turn on low-data mode."}
            </p>
          </div>
        </div>
        <label className="checkbox-row" style={{ border: 0 }}>
          <input
            type="checkbox"
            checked={lowBandwidth}
            onChange={(event) => setLowBandwidth(event.target.checked)}
          />
          <span>
            <strong style={{ fontSize: "0.95rem" }}>
              {es ? "Usar modo de pocos datos" : "Use low-data mode"}
            </strong>
            <span className="hint" style={{ display: "block" }}>
              {es
                ? "Texto primero, sin video automático. Recomendado si pagas por datos."
                : "Text first, no autoplay video. Recommended if you pay for data."}
            </span>
          </span>
        </label>
      </section>

      <section className="form-section stack">
        <h2 className="form-legend">
          <span>04</span> {es ? "¿Qué idioma prefieres?" : "Which language do you prefer?"}
        </h2>
        <div className="three-col">
          <div className="field">
            <label className="label" htmlFor="contentLang">{es ? "Lecciones" : "Lessons"}</label>
            <select className="select" id="contentLang" name="contentLang" defaultValue={lang}>
              <option value="en">English</option>
              <option value="es">Español</option>
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="uiLang">{es ? "Interfaz" : "Interface"}</label>
            <select className="select" id="uiLang" name="uiLang" defaultValue={lang}>
              <option value="en">English</option>
              <option value="es">Español</option>
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="aiLang">{es ? "Acompañante" : "Companion"}</label>
            <select className="select" id="aiLang" name="aiLang" defaultValue={lang}>
              <option value="en">English</option>
              <option value="es">Español</option>
            </select>
          </div>
        </div>
      </section>

      <div className="row-between" style={{ borderTop: "1px solid var(--rule)", paddingTop: "1.2rem", flexWrap: "wrap", gap: "0.75rem" }}>
        <Link className="btn btn-quiet" href="/dashboard">
          {es ? "Saltar por ahora" : "Skip for now"}
        </Link>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? (es ? "Creando tu plan…" : "Creating your plan…") : es ? "Crear mi plan de inicio" : "Create my starting plan"}
        </button>
      </div>
      <p className="tiny muted">
        {es
          ? "Todas las preguntas son opcionales. No evaluamos tu inteligencia ni tus ingresos."
          : "Every question is optional. We do not judge your intelligence or your income."}
      </p>
    </form>
  );
}
