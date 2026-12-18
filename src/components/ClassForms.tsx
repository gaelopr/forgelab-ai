"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Lang } from "@/lib/i18n";

export function CreateClassForm({ lang }: { lang: Lang }) {
  const es = lang === "es";
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", name }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? (es ? "No se pudo crear la clase." : "Could not create the class."));
        return;
      }
      setName("");
      router.refresh();
    } catch {
      setError(es ? "Sin conexión." : "No connection.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="stack" onSubmit={submit}>
      {error ? (
        <p className="banner banner-danger" role="alert">
          {error}
        </p>
      ) : null}
      <div className="field">
        <label className="label" htmlFor="class-name">
          {es ? "Nombre de la clase" : "Class name"}
        </label>
        <div className="row" style={{ flexWrap: "wrap" }}>
          <input
            className="input"
            id="class-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            minLength={3}
            maxLength={80}
            required
            style={{ flex: "1 1 14rem" }}
          />
          <button className="btn btn-primary" type="submit" disabled={pending || name.trim().length < 3}>
            {pending ? (es ? "Creando…" : "Creating…") : es ? "Crear clase" : "Create class"}
          </button>
        </div>
      </div>
    </form>
  );
}

export function JoinClassForm({ lang }: { lang: Lang }) {
  const es = lang === "es";
  const router = useRouter();
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "join", code }),
      });
      const data = (await response.json()) as { error?: string; already?: boolean };
      if (!response.ok) {
        setError(data.error ?? (es ? "No se encontró la clase." : "Class not found."));
        return;
      }
      setMessage(
        data.already
          ? es
            ? "Ya estabas en esa clase."
            : "You were already in that class."
          : es
            ? "Te uniste a la clase."
            : "You joined the class.",
      );
      setCode("");
      router.refresh();
    } catch {
      setError(es ? "Sin conexión." : "No connection.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="stack" onSubmit={submit}>
      {error ? (
        <p className="banner banner-danger" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="banner" role="status">
          {message}
        </p>
      ) : null}
      <div className="field">
        <label className="label" htmlFor="class-code">
          {es ? "Código de la clase" : "Class code"}
        </label>
        <div className="row" style={{ flexWrap: "wrap" }}>
          <input
            className="input mono"
            id="class-code"
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            maxLength={8}
            autoCapitalize="characters"
            autoComplete="off"
            placeholder="ABC234"
            required
            style={{ flex: "1 1 10rem" }}
          />
          <button className="btn btn-primary" type="submit" disabled={pending || code.trim().length < 4}>
            {pending ? (es ? "Uniendo…" : "Joining…") : es ? "Unirme" : "Join"}
          </button>
        </div>
        <p className="hint">
          {es ? "Tu docente te da un código de 6 letras y números." : "Your educator gives you a 6-letter and number code."}
        </p>
      </div>
    </form>
  );
}

export function AssignClassForm({
  lang,
  classId,
  paths,
}: {
  lang: Lang;
  classId: string;
  paths: { id: string; title: string; milestones: { id: string; title: string }[] }[];
}) {
  const es = lang === "es";
  const router = useRouter();
  const [pathId, setPathId] = useState(paths[0]?.id ?? "");
  const [milestoneId, setMilestoneId] = useState("");
  const [note, setNote] = useState("");
  const [due, setDue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const selected = paths.find((path) => path.id === pathId);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "assign",
          classId,
          pathId,
          milestoneId: milestoneId || null,
          note,
          dueAt: due ? new Date(`${due}T23:59:59`).getTime() : undefined,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? (es ? "No se pudo asignar." : "Could not assign."));
        return;
      }
      setMilestoneId("");
      setNote("");
      setDue("");
      router.refresh();
    } catch {
      setError(es ? "Sin conexión." : "No connection.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="stack" onSubmit={submit}>
      {error ? (
        <p className="banner banner-danger" role="alert">
          {error}
        </p>
      ) : null}
      <div className="grid-cards">
        <div className="field">
          <label className="label" htmlFor={`assign-path-${classId}`}>
            {es ? "Ruta" : "Path"}
          </label>
          <select
            className="select"
            id={`assign-path-${classId}`}
            value={pathId}
            onChange={(event) => {
              setPathId(event.target.value);
              setMilestoneId("");
            }}
          >
            {paths.map((path) => (
              <option key={path.id} value={path.id}>
                {path.title}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor={`assign-milestone-${classId}`}>
            {es ? "Hito (opcional)" : "Milestone (optional)"}
          </label>
          <select
            className="select"
            id={`assign-milestone-${classId}`}
            value={milestoneId}
            onChange={(event) => setMilestoneId(event.target.value)}
          >
            <option value="">{es ? "Toda la ruta" : "The whole path"}</option>
            {selected?.milestones.map((milestone) => (
              <option key={milestone.id} value={milestone.id}>
                {milestone.title}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor={`assign-due-${classId}`}>
            {es ? "Fecha límite (opcional)" : "Due date (optional)"}
          </label>
          <input
            className="input"
            id={`assign-due-${classId}`}
            type="date"
            value={due}
            onChange={(event) => setDue(event.target.value)}
          />
        </div>
      </div>
      <div className="field">
        <label className="label" htmlFor={`assign-note-${classId}`}>
          {es ? "Nota para la clase (opcional)" : "Note for the class (optional)"}
        </label>
        <input
          className="input"
          id={`assign-note-${classId}`}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={500}
        />
      </div>
      <div>
        <button className="btn btn-sm btn-primary" type="submit" disabled={pending || !pathId}>
          {pending ? (es ? "Asignando…" : "Assigning…") : es ? "Asignar trabajo" : "Assign work"}
        </button>
      </div>
    </form>
  );
}
