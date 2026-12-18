import { paths } from "@/content";
import type { LearningPath, Milestone, Project } from "@/content/types";
import type { Localized } from "@/lib/i18n";
import type { ProgressRow } from "./db";

export function getPath(pathId: string): LearningPath | undefined {
  return paths.find((path) => path.id === pathId);
}

export function allMilestones(path: LearningPath): Milestone[] {
  return path.stages.flatMap((stage) => stage.project.milestones);
}

export function findMilestone(milestoneId: string): { path: LearningPath; milestone: Milestone; project: Project } | undefined {
  for (const path of paths) {
    for (const stage of path.stages) {
      const milestone = stage.project.milestones.find((m) => m.id === milestoneId);
      if (milestone) return { path, milestone, project: stage.project };
    }
  }
  return undefined;
}

export function findProject(projectId: string): { path: LearningPath; project: Project } | undefined {
  for (const path of paths) {
    for (const stage of path.stages) {
      if (stage.project.id === projectId) return { path, project: stage.project };
    }
  }
  return undefined;
}

export function nextMilestone(path: LearningPath, progress: ProgressRow[]): Milestone | null {
  const done = new Set(progress.filter((p) => p.status === "completed").map((p) => p.milestone_id));
  return allMilestones(path).find((m) => !done.has(m.id)) ?? null;
}

export function previousMilestone(path: LearningPath, milestoneId: string): Milestone | null {
  const list = allMilestones(path);
  const index = list.findIndex((m) => m.id === milestoneId);
  return index > 0 ? list[index - 1] : null;
}

export function isUnlocked(
  path: LearningPath,
  milestoneId: string,
  progress: ProgressRow[],
  diagnosticStartId?: string | null,
): boolean {
  const list = allMilestones(path);
  const index = list.findIndex((m) => m.id === milestoneId);
  if (index <= 0) return true;
  // A diagnostic can suggest a starting point. It opens that milestone and the
  // ones before it, but it never marks any concept as mastered.
  if (diagnosticStartId) {
    const startIndex = list.findIndex((m) => m.id === diagnosticStartId);
    if (startIndex >= 0 && index <= startIndex) return true;
  }
  const previous = list[index - 1];
  return Boolean(previous && progress.some((p) => p.milestone_id === previous.id && p.status === "completed"));
}

export function pathProgress(path: LearningPath, progress: ProgressRow[]) {
  const milestones = allMilestones(path);
  const completed = milestones.filter((m) =>
    progress.some((p) => p.milestone_id === m.id && p.status === "completed"),
  ).length;
  const started = milestones.filter((m) => progress.some((p) => p.milestone_id === m.id)).length;
  return {
    total: milestones.length,
    completed,
    started,
    percent: milestones.length ? Math.round((completed / milestones.length) * 100) : 0,
    next: nextMilestone(path, progress),
    finished: completed === milestones.length,
  };
}

export function projectProgress(project: Project, progress: ProgressRow[]) {
  const completed = project.milestones.filter((m) =>
    progress.some((p) => p.milestone_id === m.id && p.status === "completed"),
  ).length;
  return {
    total: project.milestones.length,
    completed,
    percent: project.milestones.length
      ? Math.round((completed / project.milestones.length) * 100)
      : 0,
  };
}

/**
 * Mastery is derived from evidence, never from time spent.
 * 0 not introduced, 1 introduced, 2 developing, 3 competent, 4 independent, 5 advanced.
 */
export function skillLevels(progress: ProgressRow[]): Map<string, { level: number; evidence: string[] }> {
  const map = new Map<string, { level: number; evidence: string[] }>();
  for (const path of paths) {
    for (const milestone of allMilestones(path)) {
      const row = progress.find((p) => p.milestone_id === milestone.id);
      if (!row) continue;
      for (const skillId of milestone.skills) {
        const entry = map.get(skillId) ?? { level: 0, evidence: [] };
        if (row.status === "completed") {
          entry.evidence.push(milestone.id);
          const count = entry.evidence.length;
          entry.level = count >= 4 ? 5 : count === 3 ? 4 : count === 2 ? 3 : 2;
        } else {
          entry.level = Math.max(entry.level, 1);
        }
        map.set(skillId, entry);
      }
    }
  }
  return map;
}

export function skillLabel(skillId: string): Localized {
  for (const path of paths) {
    const skill = path.skills.find((s) => s.id === skillId);
    if (skill) return skill.label;
  }
  return { en: skillId, es: skillId };
}

const REVIEW_DAYS = [1, 3, 7, 16, 35];

/**
 * Spaced repetition schedule. A completed milestone returns after 1, 3, 7, 16
 * and 35 days. We show the next review date and put a milestone in the queue
 * once it is at least 3 days old, so the list is never empty on day one.
 */
export function reviewsDue(progress: ProgressRow[], now = Date.now()) {
  const day = 1000 * 60 * 60 * 24;
  return progress
    .filter((row) => row.status === "completed")
    .map((row) => {
      const found = findMilestone(row.milestone_id);
      const daysSince = (now - row.updated_at) / day;
      const nextInterval = REVIEW_DAYS.find((interval) => interval > daysSince) ?? 35;
      const due = row.updated_at + nextInterval * day;
      return { row, milestone: found?.milestone, path: found?.path, due, daysSince };
    })
    .filter((item) => item.milestone && item.daysSince >= 3)
    .sort((a, b) => a.due - b.due);
}

export function recommendPath(input: {
  goal?: string | null;
  experience?: string | null;
}): string {
  const goal = input.goal ?? "";
  const experience = input.experience ?? "none";
  if (goal === "ai" || goal === "data") return "ai-data-analyzer";
  if (goal === "english") return "english-for-work";
  if (goal === "finance" || goal === "business" || goal === "math") return "money-basics";
  if (goal === "web" || goal === "digital" || goal === "portfolio") return "web-productivity-app";
  if (goal === "programming" || goal === "job" || goal === "career") {
    if (goal === "programming") return "python-expense-tracker";
    return experience === "none" ? "money-basics" : "web-productivity-app";
  }
  if (goal === "science" || goal === "school" || goal === "health" || goal === "agriculture" || goal === "trade" || goal === "art") {
    return "money-basics";
  }
  return "python-expense-tracker";
}
