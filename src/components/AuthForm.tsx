"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export function AuthForm({ mode, lang }: { mode: "login" | "signup"; lang: "en" | "es" }) {
  const router = useRouter();
  const es = lang === "es";
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [ageGroup, setAgeGroup] = useState<"adult" | "teen" | "child">("adult");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const payload =
      mode === "signup"
        ? {
            name: form.get("name"),
            email: form.get("email"),
            password: form.get("password"),
            ageGroup,
            guardianEmail: form.get("guardianEmail") ?? "",
            guardianConsent: form.get("guardianConsent") === "on",
          }
        : {
            email: form.get("email"),
            password: form.get("password"),
          };
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { redirect?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? (es ? "No se pudo continuar." : "Could not continue."));
        setPending(false);
        return;
      }
      router.push(data.redirect ?? "/dashboard");
      router.refresh();
    } catch {
      setError(
        es
          ? "Sin conexión. Necesitas internet para entrar la primera vez."
          : "No connection. You need internet to sign in the first time.",
      );
      setPending(false);
    }
  }

  return (
    <form className="stack" onSubmit={submit} noValidate>
      {error ? (
        <p className="banner banner-danger" role="alert">
          {error}
        </p>
      ) : null}
      {mode === "signup" ? (
        <>
          <div className="field">
            <label className="label" htmlFor="name">
              {es ? "Nombre" : "Name"}
            </label>
            <input className="input" id="name" name="name" autoComplete="name" required minLength={2} />
          </div>
          <div className="field">
            <label className="label" htmlFor="ageGroup">
              {es ? "¿Cuántos años tienes?" : "How old are you?"}
            </label>
            <select
              className="select"
              id="ageGroup"
              name="ageGroup"
              value={ageGroup}
              onChange={(event) => setAgeGroup(event.target.value as "adult" | "teen" | "child")}
            >
              <option value="adult">{es ? "18 años o más" : "18 or older"}</option>
              <option value="teen">{es ? "De 13 a 17 años" : "13 to 17"}</option>
              <option value="child">{es ? "Menos de 13 años" : "Under 13"}</option>
            </select>
          </div>
          {ageGroup !== "adult" ? (
            <div className="field">
              <label className="label" htmlFor="guardianEmail">
                {es ? "Correo de tu padre, madre o tutor" : "Parent or guardian email"}
              </label>
              <input
                className="input"
                id="guardianEmail"
                name="guardianEmail"
                type="email"
                autoComplete="off"
                required={ageGroup === "child"}
              />
              <p className="hint">
                {es
                  ? ageGroup === "child"
                    ? "Obligatorio para menores de 13 años. Lo usamos solo para pedir permiso."
                    : "Opcional. Sirve para avisar a tu familia si lo necesitas."
                  : ageGroup === "child"
                    ? "Required under 13. We use it only to record adult consent."
                    : "Optional. Used only if you want a family member to help."}
              </p>
            </div>
          ) : null}
          {ageGroup === "child" ? (
            <label className="checkbox-row" style={{ border: "1px solid var(--rule)", borderRadius: "10px" }}>
              <input type="checkbox" name="guardianConsent" required />
              <span className="small">
                {es
                  ? "Mi padre, madre o tutor revisó esta cuenta y da permiso para que aprenda en Openlearn."
                  : "My parent or guardian reviewed this account and gives permission for me to learn on Openlearn."}
              </span>
            </label>
          ) : null}
        </>
      ) : null}
      <div className="field">
        <label className="label" htmlFor="email">
          {es ? "Correo electrónico" : "Email"}
        </label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label className="label" htmlFor="password">
          {es ? "Contraseña" : "Password"}
        </label>
        <input
          className="input"
          id="password"
          name="password"
          type="password"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          required
          minLength={8}
          aria-describedby={mode === "signup" ? "password-hint" : undefined}
        />
        {mode === "signup" ? (
          <p className="hint" id="password-hint">
            {es ? "Al menos 8 caracteres." : "At least 8 characters."}
          </p>
        ) : null}
      </div>
      <button className="btn btn-primary btn-block" type="submit" disabled={pending}>
        {pending
          ? es
            ? "Un momento…"
            : "One moment…"
          : mode === "login"
            ? es
              ? "Iniciar sesión"
              : "Sign in"
            : es
              ? "Crear cuenta"
              : "Create account"}
      </button>
      <div className="row-between" style={{ flexWrap: "wrap", gap: "0.5rem" }}>
        <p className="small muted" style={{ margin: 0 }}>
          {mode === "login" ? (
            <Link href="/signup">{es ? "¿Eres nuevo? Crea una cuenta gratis" : "New here? Create a free account"}</Link>
          ) : (
            <Link href="/login">{es ? "¿Ya tienes cuenta? Inicia sesión" : "Already have an account? Sign in"}</Link>
          )}
        </p>
        {mode === "login" ? (
          <p className="small muted" style={{ margin: 0 }}>
            <Link href="/forgot-password">{es ? "¿Olvidaste tu contraseña?" : "Forgot your password?"}</Link>
          </p>
        ) : null}
      </div>
    </form>
  );
}
