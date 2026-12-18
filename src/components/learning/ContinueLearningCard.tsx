import Link from "next/link";
import { ArrowRight, Clock, FolderKanban } from "lucide-react";
import { Trail } from "@/components/Trail";
import type { Milestone } from "@/content/types";
import type { Lang } from "@/lib/i18n";

export function ContinueLearningCard({
  pathId,
  pathTitle,
  projectId,
  projectTitle,
  milestoneId,
  milestoneTitle,
  milestoneDescription,
  minutes,
  percent,
  completed,
  total,
  milestones,
  doneIds,
  lang,
}: {
  pathId: string;
  pathTitle: string;
  projectId: string;
  projectTitle: string;
  milestoneId: string;
  milestoneTitle: string;
  milestoneDescription: string;
  minutes: number;
  percent: number;
  completed: number;
  total: number;
  milestones: Milestone[];
  doneIds: string[];
  lang: Lang;
}) {
  const es = lang === "es";
  return (
    <section className="continue-card" aria-labelledby="continue-heading">
      <div className="continue-main">
        <div className="row-between">
          <p className="eyebrow" id="continue-heading">
            {es ? "Continúa aprendiendo" : "Continue learning"}
          </p>
          <Link className="small" href={`/paths/${pathId}`} style={{ color: "var(--forest)", fontWeight: 600 }}>
            {es ? "Ver ruta" : "View path"}
          </Link>
        </div>
        <p className="small muted" style={{ marginTop: "0.7rem" }}>
          {pathTitle} · {projectTitle}
        </p>
        <h2>{milestoneTitle}</h2>
        <p>{milestoneDescription}</p>
        <div style={{ marginTop: "0.9rem" }}>
          <Trail milestones={milestones} currentId={milestoneId} doneIds={doneIds} lang={lang} height={72} />
        </div>
        <p className="tiny muted">
          <Clock size={14} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px", marginRight: "0.3rem" }} />
          {minutes} {es ? "min" : "min"} · {completed}/{total} {es ? "hitos" : "milestones"}
        </p>
      </div>
      <div className="continue-side">
        <div>
          <p className="big-count">
            {String(completed).padStart(2, "0")}
            <span> / {String(total).padStart(2, "0")}</span>
          </p>
          <div className="bar" style={{ marginTop: "0.65rem" }} role="progressbar" aria-label={es ? "Progreso de la ruta" : "Path progress"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
            <span style={{ width: `${percent}%` }} />
          </div>
          <p className="tiny muted" style={{ marginTop: "0.35rem" }}>
            {percent}% {es ? "completado" : "complete"}
          </p>
        </div>
        <div className="stack" style={{ gap: "0.5rem" }}>
          <Link className="btn btn-primary btn-block" href={`/learn/${pathId}/${milestoneId}`}>
            {es ? "Seguir aprendiendo" : "Continue learning"} <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link className="btn btn-block" href={`/workspace/${projectId}`}>
            <FolderKanban size={16} aria-hidden="true" /> {es ? "Abrir espacio" : "Open workspace"}
          </Link>
        </div>
      </div>
    </section>
  );
}
