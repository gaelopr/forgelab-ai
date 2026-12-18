import Link from "next/link";
import { ArrowRight, Clock, FolderKanban, WifiOff } from "lucide-react";

export function LearningPathCard({
  href,
  ctaHref,
  title,
  category,
  description,
  level,
  hours,
  skills,
  project,
  offline,
  enrolled,
  progressPercent,
  nextTitle,
  nextMinutes,
  labels,
  action,
}: {
  href: string;
  ctaHref?: string;
  title: string;
  category: string;
  description: string;
  level: string;
  hours: number;
  skills: string[];
  project: string;
  offline: boolean;
  enrolled: boolean;
  progressPercent?: number;
  nextTitle?: string | null;
  nextMinutes?: number | null;
  labels: {
    start: string;
    enrolled: string;
    available: string;
    inDevelopment: string;
    skills: string;
    offline: string;
    next: string;
  };
  action?: React.ReactNode;
}) {
  return (
    <article className="path-card">
      <div className="path-card-top">
        <span className="badge badge-blue">{category}</span>
        <span className="badge">{level}</span>
      </div>
      <h3>
        <Link href={href}>{title}</Link>
      </h3>
      <p>{description}</p>
      <div className="path-card-meta">
        <span className="row" style={{ gap: "0.3rem" }}>
          <Clock size={15} aria-hidden="true" /> {hours} h
        </span>
        {offline ? (
          <span className="row" style={{ gap: "0.3rem" }}>
            <WifiOff size={15} aria-hidden="true" /> {labels.offline}
          </span>
        ) : null}
        <span className="row" style={{ gap: "0.3rem" }}>
          <FolderKanban size={15} aria-hidden="true" /> {project}
        </span>
      </div>
      <div className="row" style={{ gap: "0.35rem" }}>
        {skills.slice(0, 3).map((skill) => (
          <span className="badge" key={skill}>
            {skill}
          </span>
        ))}
      </div>
      {enrolled ? (
        <div>
          <div className="row-between tiny muted">
            <span>{nextTitle ? `${labels.next}: ${nextTitle}` : labels.enrolled}</span>
            <span>{progressPercent ?? 0}%</span>
          </div>
          <div className="bar" style={{ marginTop: "0.3rem" }} aria-hidden="true">
            <span style={{ width: `${progressPercent ?? 0}%` }} />
          </div>
        </div>
      ) : null}
      <div className="path-card-actions">
        <Link className="btn btn-sm btn-primary" href={ctaHref ?? href}>
          {enrolled ? labels.enrolled : labels.start}
          {nextMinutes ? ` · ${nextMinutes} min` : ""} <ArrowRight size={15} aria-hidden="true" />
        </Link>
        {action ? <div>{action}</div> : null}
      </div>
    </article>
  );
}
