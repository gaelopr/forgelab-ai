import Link from "next/link";

export function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="plate">
      <div className="plate-body stack">
        <h2 style={{ fontSize: "1.35rem" }}>{title}</h2>
        <p className="small muted">{description}</p>
        {actionHref && actionLabel ? (
          <Link className="btn btn-primary" href={actionHref} style={{ justifySelf: "start" }}>
            {actionLabel}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
