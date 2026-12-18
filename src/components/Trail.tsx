import type { Milestone } from "@/content/types";
import { pick, type Lang } from "@/lib/i18n";

/**
 * The trail: OPENLEARN's signature project graphic.
 * A thin path with square nodes, a filled node for work done, a ring for the
 * current step, and a hollow node for what comes next.
 */
export function Trail({
  milestones,
  currentId,
  doneIds,
  lang,
  height = 96,
}: {
  milestones: Milestone[];
  currentId?: string | null;
  doneIds: string[];
  lang: Lang;
  height?: number;
}) {
  const count = Math.max(1, milestones.length);
  const labelled = milestones.length > 0;
  const width = 320;
  const left = 14;
  const right = width - 14;
  const step = count > 1 ? (right - left) / (count - 1) : 0;
  const y = 34;

  return (
    <svg
      className="trail-figure"
      viewBox={`0 0 ${width} ${height}`}
      role={labelled ? "img" : undefined}
      aria-label={labelled ? milestones.map((m, i) => `${i + 1}. ${pick(m.title, lang)}`).join(", ") : undefined}
      aria-hidden={labelled ? undefined : true}
      preserveAspectRatio="none"
      style={{ height: `${height}px` }}
    >
      <path
        d={`M${left} ${y}H${right}`}
        stroke="var(--rule-strong)"
        strokeWidth="1"
        fill="none"
      />
      {milestones.map((milestone, index) => {
        const x = left + step * index;
        const done = doneIds.includes(milestone.id);
        const current = !done && currentId === milestone.id;
        return (
          <g key={milestone.id} className="trail-node">
            {current ? (
              <circle cx={x} cy={y} r="9" fill="none" stroke="var(--forest)" strokeWidth="1" opacity="0.35" />
            ) : null}
            <rect
              x={x - 5}
              y={y - 5}
              width="10"
              height="10"
              transform={`rotate(45 ${x} ${y})`}
              fill={done ? "var(--forest)" : current ? "var(--surface)" : "var(--paper)"}
              stroke={done || current ? "var(--forest)" : "var(--rule-strong)"}
              strokeWidth={current ? 2 : 1.2}
            />
            <text className="trail-label" x={x} y={y + 26} textAnchor="middle">
              {String(index + 1).padStart(2, "0")}
            </text>
            <title>
              {`${index + 1}. ${pick(milestone.title, lang)}${done ? " — done" : current ? " — now" : ""}`}
            </title>
          </g>
        );
      })}
    </svg>
  );
}
