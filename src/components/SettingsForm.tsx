"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { t, type Lang } from "@/lib/i18n";
import type { Profile } from "@/lib/db";

export function SettingsForm({ profile, lang }: { profile: Profile; lang: Lang }) {
  const router = useRouter();
  const [form, setForm] = useState({
    ui_lang: profile.ui_lang,
    content_lang: profile.content_lang,
    ai_lang: profile.ai_lang,
    font_scale: profile.font_scale,
    reading_width: profile.reading_width,
    reading_mode: profile.reading_mode,
    explanation_style: profile.explanation_style,
    minutes_per_day: profile.minutes_per_day,
    low_bandwidth: Boolean(profile.low_bandwidth),
    dyslexia: Boolean(profile.dyslexia),
    high_contrast: Boolean(profile.high_contrast),
    reduce_motion: Boolean(profile.reduce_motion),
  });
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  async function save() {
    setStatus("saving");
    try {
      const response = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!response.ok) throw new Error("failed");
      // Apply reading preferences right away, before the next server render.
      const root = document.documentElement;
      root.dataset.font = form.font_scale;
      root.dataset.dyslexia = form.dyslexia ? "true" : "false";
      root.dataset.contrast = form.high_contrast ? "high" : "normal";
      root.dataset.motion = form.reduce_motion ? "reduced" : "normal";
      root.dataset.reading = form.reading_mode;
      root.dataset.readingWidth = form.reading_width;
      root.dataset.lowdata = form.low_bandwidth ? "true" : "false";
      setStatus("saved");
      router.refresh();
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="stack-lg">
      <section>
        <div className="section-head">
          <div>
            <p className="eyebrow">01</p>
            <h2 style={{ marginTop: "0.3rem" }}>{t(lang, "common.language")}</h2>
          </div>
          <span className="tiny muted">
            {lang === "es" ? "Interfaz, lecciones y tutor son independientes." : "Interface, lessons and tutor are separate."}
          </span>
        </div>
        <div className="grid-cards three">
          <div className="field">
            <label className="label" htmlFor="ui_lang">{t(lang, "settings.uiLang")}</label>
            <select
              className="select"
              id="ui_lang"
              value={form.ui_lang}
              onChange={(event) => setForm({ ...form, ui_lang: event.target.value as "en" | "es" })}
            >
              <option value="en">English</option>
              <option value="es">Español</option>
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="content_lang">{t(lang, "settings.contentLang")}</label>
            <select
              className="select"
              id="content_lang"
              value={form.content_lang}
              onChange={(event) => setForm({ ...form, content_lang: event.target.value as "en" | "es" })}
            >
              <option value="en">English</option>
              <option value="es">Español</option>
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="ai_lang">{t(lang, "settings.aiLang")}</label>
            <select
              className="select"
              id="ai_lang"
              value={form.ai_lang}
              onChange={(event) => setForm({ ...form, ai_lang: event.target.value as "en" | "es" })}
            >
              <option value="en">English</option>
              <option value="es">Español</option>
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="explanation_style">
              {lang === "es" ? "Estilo preferido del acompañante" : "Preferred companion style"}
            </label>
            <select
              className="select"
              id="explanation_style"
              value={form.explanation_style}
              onChange={(event) =>
                setForm({ ...form, explanation_style: event.target.value as Profile["explanation_style"] })
              }
            >
              <option value="simple">{lang === "es" ? "Simple" : "Simple"}</option>
              <option value="detailed">{lang === "es" ? "Detallado" : "Detailed"}</option>
              <option value="visual">{lang === "es" ? "Visual" : "Visual"}</option>
              <option value="analogy">{lang === "es" ? "Analogía" : "Analogy"}</option>
              <option value="step">{lang === "es" ? "Paso a paso" : "Step by step"}</option>
              <option value="example">{lang === "es" ? "Ejemplo" : "Example"}</option>
            </select>
          </div>
        </div>
      </section>

      <section>
        <div className="section-head">
          <div>
            <p className="eyebrow">02</p>
            <h2 style={{ marginTop: "0.3rem" }}>
              {lang === "es" ? "Lectura y comodidad" : "Reading and comfort"}
            </h2>
          </div>
        </div>
        <div className="grid-cards">
          <div className="field">
            <label className="label" htmlFor="font_scale">{t(lang, "settings.fontScale")}</label>
            <select
              className="select"
              id="font_scale"
              value={form.font_scale}
              onChange={(event) => setForm({ ...form, font_scale: event.target.value as "sm" | "md" | "lg" })}
            >
              <option value="sm">{lang === "es" ? "Pequeño" : "Small"}</option>
              <option value="md">{lang === "es" ? "Normal" : "Normal"}</option>
              <option value="lg">{lang === "es" ? "Grande" : "Large"}</option>
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="reading_width">
              {lang === "es" ? "Ancho de lectura" : "Reading width"}
            </label>
            <select
              className="select"
              id="reading_width"
              value={form.reading_width}
              onChange={(event) =>
                setForm({ ...form, reading_width: event.target.value as Profile["reading_width"] })
              }
            >
              <option value="compact">{lang === "es" ? "Compacto" : "Compact"}</option>
              <option value="comfortable">{lang === "es" ? "Cómodo" : "Comfortable"}</option>
              <option value="wide">{lang === "es" ? "Amplio" : "Wide"}</option>
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="reading_mode">
              {lang === "es" ? "Modo de lectura" : "Reading mode"}
            </label>
            <select
              className="select"
              id="reading_mode"
              value={form.reading_mode}
              onChange={(event) =>
                setForm({ ...form, reading_mode: event.target.value as Profile["reading_mode"] })
              }
            >
              <option value="full">{lang === "es" ? "Completo" : "Full"}</option>
              <option value="calm">{lang === "es" ? "Menos elementos visuales" : "Reduced clutter"}</option>
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="minutes_per_day">{t(lang, "settings.studyTime")}</label>
            <select
              className="select"
              id="minutes_per_day"
              value={form.minutes_per_day}
              onChange={(event) => setForm({ ...form, minutes_per_day: Number(event.target.value) })}
            >
              {[15, 30, 45, 60, 90, 120].map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes} {t(lang, "common.minutes")}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ marginTop: "1.2rem", borderTop: "1px solid var(--rule)" }}>
          <label className="checkbox-row" style={{ borderBottom: "1px solid var(--rule-soft)" }}>
            <input
              type="checkbox"
              checked={form.low_bandwidth}
              onChange={(event) => setForm({ ...form, low_bandwidth: event.target.checked })}
            />
            <span>
              <strong style={{ fontSize: "0.9rem" }}>{t(lang, "settings.lowBandwidth")}</strong>
              <span className="hint" style={{ display: "block" }}>{t(lang, "settings.lowBandwidthHint")}</span>
            </span>
          </label>
          <label className="checkbox-row" style={{ borderBottom: "1px solid var(--rule-soft)" }}>
            <input
              type="checkbox"
              checked={form.dyslexia}
              onChange={(event) => setForm({ ...form, dyslexia: event.target.checked })}
            />
            <span>
              <span style={{ fontSize: "0.9rem" }}>{t(lang, "settings.dyslexia")}</span>
              <span className="hint" style={{ display: "block" }}>
                {lang === "es"
                  ? "Usa letra Verdana y más espacio entre líneas. Ninguna fuente mejora la lectura de todas las personas."
                  : "Uses Verdana with extra letter and line spacing. No single font improves reading for everyone."}
              </span>
            </span>
          </label>
          <label className="checkbox-row" style={{ borderBottom: "1px solid var(--rule-soft)" }}>
            <input
              type="checkbox"
              checked={form.high_contrast}
              onChange={(event) => setForm({ ...form, high_contrast: event.target.checked })}
            />
            <span style={{ fontSize: "0.9rem" }}>{t(lang, "settings.contrast")}</span>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.reduce_motion}
              onChange={(event) => setForm({ ...form, reduce_motion: event.target.checked })}
            />
            <span style={{ fontSize: "0.9rem" }}>{t(lang, "settings.reduceMotion")}</span>
          </label>
        </div>

        <div className="row" style={{ marginTop: "1.2rem" }}>
          <button className="btn btn-primary" type="button" onClick={save} disabled={status === "saving"}>
            {status === "saving" ? t(lang, "common.saving") : t(lang, "common.save")}
          </button>
          {status === "saved" ? (
            <span className="mono" style={{ fontSize: "0.64rem", color: "var(--forest)" }} role="status">
              ✓ {t(lang, "common.saved").toUpperCase()}
            </span>
          ) : null}
          {status === "error" ? (
            <span className="small" style={{ color: "var(--danger)" }} role="alert">
              {lang === "es" ? "No se pudo guardar." : "Could not save."}
            </span>
          ) : null}
        </div>
      </section>
    </div>
  );
}
