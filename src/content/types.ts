import type { Localized } from "@/lib/i18n";

export type CheckKind =
  | "includes"
  | "not_includes"
  | "regex"
  | "min_lines"
  | "output_includes"
  | "min_words";

export interface Check {
  id: string;
  label: Localized;
  kind: CheckKind;
  value: string;
}

export interface TheorySection {
  heading: Localized;
  body: Localized;
  example?: string;
}

export type ContentStatus = "draft" | "ai_generated" | "reviewed" | "published";
export type Difficulty = "foundation" | "beginner" | "intermediate" | "advanced";

export interface ContentMeta {
  status: ContentStatus;
  version: number;
  reviewedByEducator: boolean;
  updatedAt: string;
}

/** Validation rule for one activity type. Never trusts the browser result alone. */
export interface ActivityCheck {
  kind: "equals" | "one_of" | "includes" | "min_words" | "order" | "matches";
  value: unknown;
}

interface ActivityBase {
  id: string;
  prompt: Localized;
  explanation: Localized;
  skillIds?: string[];
}

export interface ChoiceActivity extends ActivityBase {
  type: "multiple_choice";
  options: Localized[];
  answer: number;
}

export interface ShortAnswerActivity extends ActivityBase {
  type: "short_answer";
  accepted: string[];
}

export interface CalculationActivity extends ActivityBase {
  type: "calculation";
  answer: number;
  tolerance?: number;
  unit?: string;
}

export interface OrderingActivity extends ActivityBase {
  type: "ordering";
  items: Localized[];
  correctOrder: number[];
}

export interface MatchingActivity extends ActivityBase {
  type: "matching";
  pairs: { left: Localized; right: Localized }[];
}

export interface FillBlanksActivity extends ActivityBase {
  type: "fill_blanks";
  template: string;
  blanks: string[];
}

export interface WritingActivity extends ActivityBase {
  type: "writing_submission";
  minWords: number;
  criteria: Localized[];
}

export interface CodeActivity extends ActivityBase {
  type: "code_execution";
  language: "javascript" | "html" | "python";
  starter: string;
  checks: Check[];
}

export interface DataActivity extends ActivityBase {
  type: "data_interpretation";
  data: string;
  question: Localized;
  accepted: string[];
}

export interface ScenarioActivity extends ActivityBase {
  type: "scenario_decision";
  scenario: Localized;
  options: { label: Localized; feedback: Localized; quality: "best" | "partial" | "risky" }[];
}

export interface ProjectActivity extends ActivityBase {
  type: "project_submission";
  projectId: string;
  rubric: Localized[];
}

export interface ReflectionActivity extends ActivityBase {
  type: "reflection";
  minWords: number;
}

export type Activity =
  | ChoiceActivity
  | ShortAnswerActivity
  | CalculationActivity
  | OrderingActivity
  | MatchingActivity
  | FillBlanksActivity
  | WritingActivity
  | CodeActivity
  | DataActivity
  | ScenarioActivity
  | ProjectActivity
  | ReflectionActivity;

export interface HandsOn {
  language: "javascript" | "html" | "python" | "worksheet" | "writing";
  instructions: Localized;
  starter: string;
  solution: string;
  checks: Check[];
}

export interface Milestone {
  id: string;
  title: Localized;
  minutes: number;
  skills: string[];
  building: Localized;
  problem: Localized;
  activation: Localized[];
  theory: TheorySection[];
  guided: Localized[];
  handsOn: HandsOn;
  criteria: Localized[];
  reflection: Localized[];
  hints: Localized[];
  offline: boolean;
  objectives?: Localized[];
  prerequisites?: string[];
  activities?: Activity[];
  meta?: ContentMeta;
}

export interface Project {
  id: string;
  title: Localized;
  problem: Localized;
  objective: Localized;
  deliverable: Localized;
  milestones: Milestone[];
}

export interface Stage {
  id: string;
  title: Localized;
  summary: Localized;
  project: Project;
}

export interface SkillDef {
  id: string;
  label: Localized;
  why: Localized;
}

export interface LearningPath {
  id: string;
  title: Localized;
  tagline: Localized;
  domain: "programming" | "web" | "ai" | "math" | "data" | "english" | "finance" | "business" | "electronics" | "science" | "mathematics" | "languages" | "technology" | "professional-skills";
  level: Localized;
  hours: number;
  skills: SkillDef[];
  stages: Stage[];
  meta?: ContentMeta;
  difficulty?: Difficulty;
}

export interface PlannedPath {
  domain: LearningPath["domain"];
  title: Localized;
  tagline: Localized;
}
