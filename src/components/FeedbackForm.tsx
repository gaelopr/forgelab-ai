"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { t, type Lang } from "@/lib/i18n";

export function FeedbackForm({
  studentId,
  studentName,
  lang,
}: {
  studentId: string;
  studentName: string;
  lang: Lang;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    try {
      const response = await fetch("/api/educator/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, message }),
      });
      if (!response.ok) throw new Error("failed");
      setStatus("sent");
      setMessage("");
      router.refresh();
    } catch {
      setStatus("error");
    }
  }

  return (
    <form className="stack" onSubmit={send}>
      <label className="label" htmlFor={`feedback-${studentId}`}>
        {t(lang, "educator.feedback")} — {studentName}
      </label>
      <textarea
        className="textarea"
        id={`feedback-${studentId}`}
        rows={2}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        required
        minLength={5}
      />
      <div className="row">
        <button className="btn btn-sm" type="submit" disabled={status === "sending" || message.trim().length < 5}>
          {status === "sending" ? t(lang, "common.saving") : t(lang, "tutor.send")}
        </button>
        {status === "sent" ? <span className="tiny muted" role="status">{t(lang, "educator.feedbackSent")}</span> : null}
        {status === "error" ? (
          <span className="tiny" style={{ color: "var(--danger)" }} role="alert">
            {lang === "es" ? "No se pudo enviar." : "Could not send."}
          </span>
        ) : null}
      </div>
    </form>
  );
}
