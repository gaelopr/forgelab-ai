import type { Activity } from "@/content/types";
import { runChecks, scoreOf } from "./validation";

export interface ActivityResult {
  passed: boolean;
  score: number;
  detail: string;
}

function norm(value: string): string {
  return value.trim().toLowerCase().replace(/[.,!?;:]+$/g, "").replace(/\s+/g, " ");
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function numberOf(value: unknown): number {
  if (typeof value === "number") return value;
  const parsed = Number(String(value ?? "").replace(",", ".").trim());
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/**
 * Shared grading logic. Call this on the server for mastery evidence; the
 * browser uses the same result only to show feedback.
 */
export function gradeActivity(activity: Activity, answer: unknown): ActivityResult {
  let passed = false;
  let score = 0;

  switch (activity.type) {
    case "multiple_choice": {
      passed = Number(answer) === activity.answer;
      score = passed ? 100 : 0;
      break;
    }
    case "short_answer": {
      const value = norm(text(answer));
      passed = Boolean(value) && activity.accepted.some((item) => {
        const expected = norm(item);
        return value === expected || value.includes(expected);
      });
      score = passed ? 100 : 0;
      break;
    }
    case "calculation": {
      const value = numberOf(answer);
      const tolerance = Math.max(activity.tolerance ?? 0, 0.001);
      passed = Number.isFinite(value) && Math.abs(value - activity.answer) <= tolerance;
      score = passed ? 100 : 0;
      break;
    }
    case "ordering": {
      const submitted = Array.isArray(answer) ? answer.map(Number) : [];
      passed =
        submitted.length === activity.correctOrder.length &&
        submitted.every((value, index) => value === activity.correctOrder[index]);
      score = passed ? 100 : 0;
      break;
    }
    case "matching": {
      const submitted = Array.isArray(answer) ? answer.map(Number) : [];
      passed =
        submitted.length === activity.pairs.length &&
        submitted.every((value, index) => value === index);
      score = passed ? 100 : 0;
      break;
    }
    case "fill_blanks": {
      const submitted = Array.isArray(answer) ? answer.map((item) => norm(text(item))) : [];
      const correct = activity.blanks.filter((blank, index) => {
        const expected = norm(blank);
        const value = submitted[index] ?? "";
        return value === expected || expected.split("/").some((part) => norm(part) === value);
      }).length;
      passed = correct === activity.blanks.length;
      score = activity.blanks.length ? Math.round((correct / activity.blanks.length) * 100) : 0;
      break;
    }
    case "writing_submission":
    case "reflection": {
      const words = text(answer).trim().split(/\s+/).filter(Boolean).length;
      passed = words >= activity.minWords;
      score = passed ? 100 : Math.min(90, Math.round((words / Math.max(1, activity.minWords)) * 100));
      break;
    }
    case "code_execution": {
      const results = runChecks(activity.checks, text(answer), "");
      passed = results.every((result) => result.passed);
      score = scoreOf(results);
      break;
    }
    case "data_interpretation": {
      const value = norm(text(answer));
      passed = Boolean(value) && activity.accepted.some((item) => value.includes(norm(item)));
      score = passed ? 100 : 0;
      break;
    }
    case "scenario_decision": {
      const chosen = activity.options[Number(answer)];
      passed = chosen?.quality === "best";
      score = chosen?.quality === "best" ? 100 : chosen?.quality === "partial" ? 50 : 0;
      break;
    }
    case "project_submission": {
      passed = answer === true || text(answer) === "submitted";
      score = passed ? 100 : 0;
      break;
    }
  }

  return {
    passed,
    score,
    detail: passed ? "correct" : "not_yet",
  };
}
