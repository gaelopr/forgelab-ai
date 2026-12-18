"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Lang } from "@/lib/i18n";

export function ForgotPasswordForm({ lang }: { lang: Lang }) {
  const es = lang === "es";
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [devUrl, setDevUrl] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email") }),
      });
      const data = (await response.json()) as { resetUrl?: string; error?: string };
      if (!response.ok) {
        setStatus("error");
        return;
      }
      setDevUrl(data.resetUrl ?? null);
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div className="stack">
        <p className="banner" role="status">
          {es
            ? "Si existe una cuenta con ese correo, enviamos un enlace para cambiar la contraseña. Revisa tu bandeja de entrada."
            : "If an account exists for that email, we sent a link to change the password. Check your inbox."}
        </p>
        {devUrl ? (
          <p className="small" style={{ overflowWrap: "anywhere" }}>
            {es ? "Enlace de prueba (modo desarrollo): " : "Test link (development mode): "}{" "}
            <Link href={devUrl}>{devUrl}</Link>
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <form className="stack" onSubmit={submit}>
      {status === "error" ? (
        <p className="banner banner-danger" role="alert">
          {es ? "No se pudo enviar la solicitud. Intenta de nuevo." : "Could not send the request. Try again."}
        </p>
      ) : null}
      <div className="field">
        <label className="label" htmlFor="forgot-email">
          {es ? "Correo electrónico" : "Email"}
        </label>
        <input className="input" id="forgot-email" name="email" type="email" autoComplete="email" required />
      </div>
      <button className="btn btn-primary btn-block" type="submit" disabled={status === "sending"}>
        {status === "sending"
          ? es
            ? "Enviando…"
            : "Sending…"
          : es
            ? "Enviar enlace de recuperación"
            : "Send recovery link"}
      </button>
    </form>
  );
}

export function ResetPasswordForm({ lang, token }: { lang: Lang; token: string }) {
  const es = lang === "es";
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("saving");
    setError(null);
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");
    if (password !== confirm) {
      setError(es ? "Las contraseñas no coinciden." : "The passwords do not match.");
      setStatus("error");
      return;
    }
    try {
      const response = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? (es ? "No se pudo cambiar la contraseña." : "Could not change the password."));
        setStatus("error");
        return;
      }
      setStatus("done");
    } catch {
      setError(es ? "Sin conexión." : "No connection.");
      setStatus("error");
    }
  }

  if (!token) {
    return (
      <p className="banner banner-danger" role="alert">
        {es ? "Este enlace no es válido. Pide uno nuevo." : "This link is not valid. Ask for a new one."}{" "}
        <Link href="/forgot-password">{es ? "Pedir enlace" : "Request a link"}</Link>
      </p>
    );
  }

  if (status === "done") {
    return (
      <div className="stack">
        <p className="banner" role="status">
          {es
            ? "Tu contraseña cambió. Ya puedes iniciar sesión con la nueva."
            : "Your password changed. You can now sign in with the new one."}
        </p>
        <Link className="btn btn-primary" href="/login">
          {es ? "Ir a iniciar sesión" : "Go to sign in"}
        </Link>
      </div>
    );
  }

  return (
    <form className="stack" onSubmit={submit}>
      {error ? (
        <p className="banner banner-danger" role="alert">
          {error}
        </p>
      ) : null}
      <div className="field">
        <label className="label" htmlFor="reset-password">
          {es ? "Nueva contraseña" : "New password"}
        </label>
        <input
          className="input"
          id="reset-password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
        <p className="hint">{es ? "Al menos 8 caracteres." : "At least 8 characters."}</p>
      </div>
      <div className="field">
        <label className="label" htmlFor="reset-confirm">
          {es ? "Repite la contraseña" : "Repeat the password"}
        </label>
        <input
          className="input"
          id="reset-confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </div>
      <button className="btn btn-primary btn-block" type="submit" disabled={status === "saving"}>
        {status === "saving" ? (es ? "Guardando…" : "Saving…") : es ? "Guardar contraseña" : "Save password"}
      </button>
    </form>
  );
}

export function VerifyEmailForm({ lang, token }: { lang: Lang; token: string }) {
  const es = lang === "es";
  const [status, setStatus] = useState<"working" | "done" | "error">(token ? "working" : "error");
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    void (async () => {
      try {
        const response = await fetch("/api/auth/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        setStatus(response.ok ? "done" : "error");
      } catch {
        setStatus("error");
      }
    })();
  }, [token]);

  if (status === "working") {
    return (
      <p className="small muted" role="status">
        {es ? "Verificando tu correo…" : "Verifying your email…"}
      </p>
    );
  }
  return (
    <div className="stack">
      <p className={status === "done" ? "banner" : "banner banner-danger"} role={status === "done" ? "status" : "alert"}>
        {status === "done"
          ? es
            ? "Tu correo está verificado."
            : "Your email is verified."
          : es
            ? "Este enlace no es válido o ya expiró. Puedes pedir otro desde Ajustes."
            : "This link is not valid or has expired. You can ask for a new one in Settings."}
      </p>
      <Link className="btn btn-primary" href={status === "done" ? "/dashboard" : "/settings"}>
        {status === "done" ? (es ? "Ir a mi inicio" : "Go to my home") : es ? "Abrir ajustes" : "Open settings"}
      </Link>
    </div>
  );
}

export function EmailVerificationCard({ lang, verified }: { lang: Lang; verified: boolean }) {
  const es = lang === "es";
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [devUrl, setDevUrl] = useState<string | null>(null);
  const [delivered, setDelivered] = useState(false);

  if (verified) {
    return (
      <p className="small" style={{ margin: 0 }}>
        <span className="badge badge-ok">✓ {es ? "Correo verificado" : "Email verified"}</span>
      </p>
    );
  }

  async function send() {
    setStatus("sending");
    try {
      const response = await fetch("/api/auth/verify/send", { method: "POST" });
      const data = (await response.json()) as { verificationUrl?: string; delivered?: boolean };
      if (!response.ok) {
        setStatus("error");
        return;
      }
      setDelivered(Boolean(data.delivered));
      setDevUrl(data.verificationUrl ?? null);
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="stack" style={{ gap: "0.55rem" }}>
      <p className="small" style={{ margin: 0 }}>
        <span className="badge badge-warm">{es ? "Correo sin verificar" : "Email not verified"}</span>
      </p>
      <p className="small muted" style={{ margin: 0, maxWidth: "52ch" }}>
        {es
          ? "Verificar tu correo ayuda a recuperar tu cuenta si olvidas la contraseña."
          : "Verifying your email helps you recover your account if you forget your password."}
      </p>
      {status === "sent" ? (
        <div className="stack" style={{ gap: "0.4rem" }}>
          <p className="small" role="status">
            {delivered
              ? es
                ? "Enviamos el enlace a tu correo."
                : "We sent the link to your email."
              : es
                ? "No hay servicio de correo configurado. El enlace quedó en el registro del servidor."
                : "No mail service is configured. The link was written to the server log."}
          </p>
          {devUrl ? (
            <p className="small" style={{ overflowWrap: "anywhere" }}>
              {es ? "Enlace de prueba: " : "Test link: "} <Link href={devUrl}>{devUrl}</Link>
            </p>
          ) : null}
        </div>
      ) : null}
      {status === "error" ? (
        <p className="small" style={{ color: "var(--danger)" }} role="alert">
          {es ? "No se pudo enviar. Intenta de nuevo." : "Could not send. Try again."}
        </p>
      ) : null}
      <div>
        <button className="btn btn-sm" type="button" onClick={send} disabled={status === "sending"}>
          {status === "sending"
            ? es
              ? "Enviando…"
              : "Sending…"
            : es
              ? "Enviar correo de verificación"
              : "Send verification email"}
        </button>
      </div>
    </div>
  );
}
