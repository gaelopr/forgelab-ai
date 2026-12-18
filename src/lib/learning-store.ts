import "server-only";
import crypto from "node:crypto";
import { db, type ProgressRow } from "./db";

// ---------------------------------------------------------------------------
// Diagnostic attempts
// ---------------------------------------------------------------------------

export interface DiagnosticResult {
  id: number;
  path_id: string;
  level: "foundation" | "building" | "confident";
  score: number;
  answers_json: string;
  misconceptions_json: string | null;
  recommended_milestone: string | null;
  created_at: number;
}

export async function saveDiagnostic(input: {
  userId: string;
  pathId: string;
  level: DiagnosticResult["level"];
  score: number;
  answers: unknown;
  misconceptions: string[];
  recommendedMilestone: string | null;
}): Promise<number> {
  const id = await db.insert(
    `INSERT INTO diagnostic_attempts
      (user_id, path_id, level, score, answers_json, misconceptions_json, recommended_milestone, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    input.userId,
    input.pathId,
    input.level,
    input.score,
    JSON.stringify(input.answers),
    JSON.stringify(input.misconceptions),
    input.recommendedMilestone,
    Date.now(),
  );
  return Number(id);
}

export async function latestDiagnostic(userId: string, pathId: string): Promise<DiagnosticResult | null> {
  return (
    (await db
      .prepare(
        "SELECT * FROM diagnostic_attempts WHERE user_id = ? AND path_id = ? ORDER BY created_at DESC LIMIT 1",
      )
      .get(userId, pathId) as DiagnosticResult | undefined) ?? null
  );
}

export async function listDiagnostics(userId: string): Promise<DiagnosticResult[]> {
  return await db
    .prepare("SELECT * FROM diagnostic_attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT 20")
    .all(userId) as unknown as DiagnosticResult[];
}

// ---------------------------------------------------------------------------
// OpenlearnMemoryLoop
// ---------------------------------------------------------------------------

export type ReviewGrade = "again" | "hard" | "good" | "easy";

export interface MemoryItem {
  user_id: string;
  item_id: string;
  path_id: string;
  due_at: number;
  interval_days: number;
  ease: number;
  repetitions: number;
  lapses: number;
  last_grade: string | null;
  last_reviewed_at: number | null;
  created_at: number;
  updated_at: number;
}

const FIRST_INTERVALS = [0, 1, 3, 7, 14, 30];
const DAY = 1000 * 60 * 60 * 24;

/** Create review items for completed milestones. Safe to call on every read. */
export async function ensureMemoryItems(userId: string, progress: ProgressRow[]) {
  for (const row of progress) {
    if (row.status !== "completed") continue;
    const now = Date.now();
    // First review is due soon after the milestone, on the same day.
    await db.prepare(
      `INSERT INTO memory_items
        (user_id, item_id, path_id, due_at, interval_days, ease, repetitions, lapses, created_at, updated_at)
       VALUES (?, ?, ?, ?, 0, 2.3, 0, 0, ?, ?)
       ON CONFLICT DO NOTHING`,
    ).run(userId, row.milestone_id, row.path_id, Math.min(now, row.updated_at + 15 * 60 * 1000), now, now);
  }
}

export async function getMemoryItems(userId: string): Promise<MemoryItem[]> {
  return await db
    .prepare("SELECT * FROM memory_items WHERE user_id = ? ORDER BY due_at ASC")
    .all(userId) as unknown as MemoryItem[];
}

export async function dueMemoryItems(userId: string, now = Date.now()): Promise<MemoryItem[]> {
  return await db
    .prepare("SELECT * FROM memory_items WHERE user_id = ? AND due_at <= ? ORDER BY due_at ASC")
    .all(userId, now) as unknown as MemoryItem[];
}

export async function getMemoryItem(userId: string, itemId: string): Promise<MemoryItem | null> {
  return (
    (await db
      .prepare("SELECT * FROM memory_items WHERE user_id = ? AND item_id = ?")
      .get(userId, itemId) as MemoryItem | undefined) ?? null
  );
}

/**
 * A transparent, adaptive interval scheduler. Intervals start at same day,
 * 1, 3, 7, 14 and 30 days and change with the learner's rating. These are
 * study prompts, not scientifically optimal values for every person.
 */
export function nextSchedule(item: MemoryItem, grade: ReviewGrade) {
  const now = Date.now();
  let ease = item.ease;
  let repetitions = item.repetitions;
  let lapses = item.lapses;
  let intervalDays = item.interval_days;

  if (grade === "again") {
    lapses += 1;
    repetitions = 0;
    ease = Math.max(1.3, ease - 0.2);
    intervalDays = 0;
    return { dueAt: now + 10 * 60 * 1000, intervalDays, ease, repetitions, lapses };
  }
  if (grade === "hard") {
    repetitions += 1;
    ease = Math.max(1.3, ease - 0.15);
    intervalDays = repetitions === 1 ? 1 : Math.max(1, Math.round(Math.max(1, item.interval_days) * 1.2));
    return { dueAt: now + intervalDays * DAY, intervalDays, ease, repetitions, lapses };
  }
  if (grade === "easy") {
    repetitions += 1;
    ease = ease + 0.15;
    const nextIndex = Math.min(FIRST_INTERVALS.length - 1, repetitions + 1);
    intervalDays = Math.max(1, Math.round(Math.max(FIRST_INTERVALS[nextIndex], Math.max(1, item.interval_days) * 1.3)));
    return { dueAt: now + intervalDays * DAY, intervalDays, ease, repetitions, lapses };
  }
  repetitions += 1;
  ease = ease + 0.05;
  const step = Math.min(repetitions, FIRST_INTERVALS.length - 1);
  intervalDays = FIRST_INTERVALS[step];
  return { dueAt: now + Math.max(1, intervalDays) * DAY, intervalDays, ease, repetitions, lapses };
}

export async function recordReview(input: {
  userId: string;
  itemId: string;
  grade: ReviewGrade;
  confidence: number;
  correct: boolean | null;
  reviewedAt?: number;
}): Promise<MemoryItem | null> {
  const item = await getMemoryItem(input.userId, input.itemId);
  if (!item) return null;
  const schedule = nextSchedule(item, input.grade);
  const now = Math.min(Date.now(), Math.max(0, input.reviewedAt ?? Date.now()));
  await db.prepare(
    `UPDATE memory_items
     SET due_at = ?, interval_days = ?, ease = ?, repetitions = ?, lapses = ?,
         last_grade = ?, last_reviewed_at = ?, updated_at = ?
     WHERE user_id = ? AND item_id = ?`,
  ).run(
    schedule.dueAt,
    schedule.intervalDays,
    schedule.ease,
    schedule.repetitions,
    schedule.lapses,
    input.grade,
    now,
    now,
    input.userId,
    input.itemId,
  );
  await db.prepare(
    "INSERT INTO review_logs (user_id, item_id, grade, confidence, correct, reviewed_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(
    input.userId,
    input.itemId,
    input.grade,
    Math.min(5, Math.max(1, input.confidence)),
    input.correct === null ? null : input.correct ? 1 : 0,
    now,
  );
  return await getMemoryItem(input.userId, input.itemId);
}

/** Push due reviews to tomorrow without changing ease or adding a penalty. */
export async function postponeDueReviews(userId: string): Promise<number> {
  const now = Date.now();
  const until = now + DAY;
  const result = await db
    .prepare("UPDATE memory_items SET due_at = ?, updated_at = ? WHERE user_id = ? AND due_at <= ? AND due_at < ?")
    .run(until, now, userId, now, until);
  return Number(result.changes);
}

export async function reviewHistory(userId: string, itemId: string) {
  return await db
    .prepare("SELECT grade, confidence, correct, reviewed_at FROM review_logs WHERE user_id = ? AND item_id = ? ORDER BY reviewed_at DESC LIMIT 20")
    .all(userId, itemId) as unknown as { grade: string; confidence: number; correct: number | null; reviewed_at: number }[];
}

// ---------------------------------------------------------------------------
// Project drafts and submissions
// ---------------------------------------------------------------------------

export interface ProjectDraft {
  user_id: string;
  project_id: string;
  files_json: string;
  updated_at: number;
  synced_at: number | null;
}

export async function getProjectDraft(userId: string, projectId: string): Promise<ProjectDraft | null> {
  return (
    (await db
      .prepare("SELECT * FROM project_drafts WHERE user_id = ? AND project_id = ?")
      .get(userId, projectId) as ProjectDraft | undefined) ?? null
  );
}

export async function saveProjectDraft(input: {
  userId: string;
  projectId: string;
  files: unknown;
  updatedAt: number;
}): Promise<{ applied: boolean; updatedAt: number; conflict: boolean }> {
  const existing = await getProjectDraft(input.userId, input.projectId);
  if (existing && existing.updated_at > input.updatedAt + 5000) {
    await db.prepare(
      "INSERT INTO sync_conflicts (user_id, milestone_id, local_json, server_json, created_at) VALUES (?, ?, ?, ?, ?)",
    ).run(
      input.userId,
      `draft:${input.projectId}`,
      JSON.stringify({ updatedAt: input.updatedAt, files: input.files }),
      JSON.stringify(existing),
      Date.now(),
    );
    return { applied: false, updatedAt: existing.updated_at, conflict: true };
  }
  const now = Date.now();
  await db.prepare(
    `INSERT INTO project_drafts (user_id, project_id, files_json, updated_at, synced_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id, project_id) DO UPDATE SET
       files_json = excluded.files_json, updated_at = excluded.updated_at, synced_at = excluded.synced_at`,
  ).run(input.userId, input.projectId, JSON.stringify(input.files), input.updatedAt, now);
  return { applied: true, updatedAt: input.updatedAt, conflict: false };
}

export interface ProjectSubmission {
  id: string;
  user_id: string;
  project_id: string;
  deliverable: string | null;
  reflection: string | null;
  rubric_json: string;
  total_score: number;
  feedback_json: string;
  created_at: number;
  updated_at: number;
}

export async function getLatestSubmission(userId: string, projectId: string): Promise<ProjectSubmission | null> {
  return (
    (await db
      .prepare(
        "SELECT * FROM project_submissions WHERE user_id = ? AND project_id = ? ORDER BY updated_at DESC LIMIT 1",
      )
      .get(userId, projectId) as ProjectSubmission | undefined) ?? null
  );
}

export async function saveProjectSubmission(input: {
  userId: string;
  projectId: string;
  deliverable: string;
  reflection: string;
  rubric: unknown;
  totalScore: number;
  feedback: unknown;
}): Promise<ProjectSubmission> {
  const existing = await getLatestSubmission(input.userId, input.projectId);
  const now = Date.now();
  const id = existing?.id ?? crypto.randomUUID();
  if (existing) {
    await db.prepare(
      `UPDATE project_submissions
       SET deliverable = ?, reflection = ?, rubric_json = ?, total_score = ?, feedback_json = ?, updated_at = ?
       WHERE id = ?`,
    ).run(
      input.deliverable,
      input.reflection,
      JSON.stringify(input.rubric),
      input.totalScore,
      JSON.stringify(input.feedback),
      now,
      id,
    );
  } else {
    await db.prepare(
      `INSERT INTO project_submissions
       (id, user_id, project_id, deliverable, reflection, rubric_json, total_score, feedback_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      input.userId,
      input.projectId,
      input.deliverable,
      input.reflection,
      JSON.stringify(input.rubric),
      input.totalScore,
      JSON.stringify(input.feedback),
      now,
      now,
    );
  }
  return (await getLatestSubmission(input.userId, input.projectId))!;
}

// ---------------------------------------------------------------------------
// Saved opportunities
// ---------------------------------------------------------------------------

export async function listSavedOpportunities(userId: string): Promise<string[]> {
  return (
    await db
      .prepare("SELECT opportunity_id FROM saved_opportunities WHERE user_id = ? ORDER BY created_at DESC")
      .all(userId) as unknown as { opportunity_id: string }[]
  ).map((row) => row.opportunity_id);
}

export async function toggleSavedOpportunity(userId: string, opportunityId: string, save: boolean): Promise<boolean> {
  if (save) {
    await db.prepare(
      "INSERT INTO saved_opportunities (user_id, opportunity_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
    ).run(userId, opportunityId, Date.now());
    return true;
  }
  await db.prepare("DELETE FROM saved_opportunities WHERE user_id = ? AND opportunity_id = ?").run(userId, opportunityId);
  return false;
}

// ---------------------------------------------------------------------------
// Companion conversation persistence
// ---------------------------------------------------------------------------

export interface TutorMessage {
  id: number;
  role: "user" | "tutor";
  text: string;
  mode: string | null;
  milestone_id: string | null;
  created_at: number;
}

export async function listTutorMessages(userId: string, limit = 30): Promise<TutorMessage[]> {
  const rows = await db
    .prepare(
      `SELECT id, role, text, mode, milestone_id, created_at FROM (
         SELECT * FROM tutor_messages WHERE user_id = ? ORDER BY created_at DESC LIMIT ?
       ) AS recent ORDER BY created_at ASC`,
    )
    .all(userId, limit) as unknown as TutorMessage[];
  return rows.map((row) => ({ ...row }));
}

export async function addTutorMessage(input: {
  userId: string;
  role: "user" | "tutor";
  text: string;
  mode?: string | null;
  milestoneId?: string | null;
}) {
  await db.prepare(
    "INSERT INTO tutor_messages (user_id, role, text, mode, milestone_id, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(input.userId, input.role, input.text, input.mode ?? null, input.milestoneId ?? null, Date.now());
}

export async function clearTutorMessages(userId: string) {
  await db.prepare("DELETE FROM tutor_messages WHERE user_id = ?").run(userId);
}

// ---------------------------------------------------------------------------
// Sync conflicts
// ---------------------------------------------------------------------------

export async function listConflicts(userId: string, limit = 20) {
  return await db
    .prepare(
      "SELECT id, milestone_id, local_json, server_json, created_at FROM sync_conflicts WHERE user_id = ? ORDER BY created_at DESC LIMIT ?",
    )
    .all(userId, limit) as unknown as {
    id: number;
    milestone_id: string;
    local_json: string;
    server_json: string;
    created_at: number;
  }[];
}

// ---------------------------------------------------------------------------
// Learning Circles (private, small, moderated)
// ---------------------------------------------------------------------------

export interface CircleRow {
  id: string;
  name: string;
  topic: string;
  invite_code: string;
  created_by: string;
  max_members: number;
  created_at: number;
  member_count?: number;
}

function code6(): string {
  return crypto.randomBytes(4).toString("hex").slice(0, 6).toUpperCase();
}

export async function createCircle(input: { userId: string; name: string; topic: string }): Promise<CircleRow> {
  const id = crypto.randomUUID();
  const now = Date.now();
  let invite = code6();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const exists = await db.prepare("SELECT 1 FROM circles WHERE invite_code = ?").get(invite);
    if (!exists) break;
    invite = code6();
  }
  await db.prepare(
    "INSERT INTO circles (id, name, topic, invite_code, created_by, max_members, created_at) VALUES (?, ?, ?, ?, ?, 8, ?)",
  ).run(id, input.name, input.topic, invite, input.userId, now);
  await db.prepare("INSERT INTO circle_members (circle_id, user_id, role, joined_at) VALUES (?, ?, 'owner', ?)").run(
    id,
    input.userId,
    now,
  );
  return (await getCircle(id))!;
}

export async function getCircle(id: string): Promise<CircleRow | null> {
  const row = await db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM circle_members m WHERE m.circle_id = c.id) AS member_count
       FROM circles c WHERE c.id = ?`,
    )
    .get(id) as CircleRow | undefined;
  return row ? { ...row } : null;
}

export async function listUserCircles(userId: string): Promise<CircleRow[]> {
  const rows = await db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM circle_members m2 WHERE m2.circle_id = c.id) AS member_count
       FROM circles c JOIN circle_members m ON m.circle_id = c.id
       WHERE m.user_id = ? ORDER BY c.created_at DESC`,
    )
    .all(userId) as unknown as CircleRow[];
  return rows.map((row) => ({ ...row }));
}

export async function findCircleByCode(code: string): Promise<CircleRow | null> {
  const row = await db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM circle_members m WHERE m.circle_id = c.id) AS member_count
       FROM circles c WHERE c.invite_code = ?`,
    )
    .get(code.trim().toUpperCase()) as CircleRow | undefined;
  return row ? { ...row } : null;
}

export async function joinCircleByCode(userId: string, code: string): Promise<{ ok: boolean; circleId?: string; error?: string }> {
  const circle = await findCircleByCode(code);
  if (!circle) return { ok: false, error: "circle_not_found" };
  const existing = await db
    .prepare("SELECT 1 FROM circle_members WHERE circle_id = ? AND user_id = ?")
    .get(circle.id, userId);
  if (existing) return { ok: true, circleId: circle.id };
  const count = Number(
    (await db.prepare("SELECT COUNT(*) AS n FROM circle_members WHERE circle_id = ?").get(circle.id) as { n: number }).n,
  );
  if (count >= circle.max_members) return { ok: false, error: "circle_full" };
  await db.prepare("INSERT INTO circle_members (circle_id, user_id, role, joined_at) VALUES (?, ?, 'member', ?)").run(
    circle.id,
    userId,
    Date.now(),
  );
  return { ok: true, circleId: circle.id };
}

export async function leaveCircle(userId: string, circleId: string) {
  await db.prepare("DELETE FROM circle_members WHERE circle_id = ? AND user_id = ?").run(circleId, userId);
}

export async function isCircleMember(userId: string, circleId: string): Promise<boolean> {
  return Boolean(
    await db.prepare("SELECT 1 FROM circle_members WHERE circle_id = ? AND user_id = ?").get(circleId, userId),
  );
}

function displayName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Learner";
  const last = parts.length > 1 ? ` ${parts[parts.length - 1][0].toUpperCase()}.` : "";
  return `${parts[0]}${last}`;
}

export async function listCircleMembers(circleId: string) {
  return await db
    .prepare(
      `SELECT u.name, m.role, m.joined_at FROM circle_members m JOIN users u ON u.id = m.user_id
       WHERE m.circle_id = ? ORDER BY m.joined_at ASC`,
    )
    .all(circleId) as unknown as { name: string; role: string; joined_at: number }[];
}

export async function listCirclePosts(circleId: string, limit = 30) {
  const rows = await db
    .prepare(
      `SELECT p.id, p.kind, p.body, p.created_at, p.user_id, u.name
       FROM circle_posts p JOIN users u ON u.id = p.user_id
       WHERE p.circle_id = ? AND p.hidden = 0 ORDER BY p.created_at DESC LIMIT ?`,
    )
    .all(circleId, limit) as unknown as {
    id: number;
    kind: string;
    body: string;
    created_at: number;
    user_id: string;
    name: string;
  }[];
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    body: row.body,
    created_at: row.created_at,
    user_id: row.user_id,
    author: displayName(row.name),
  }));
}

export async function addCirclePost(input: {
  circleId: string;
  userId: string;
  kind: string;
  body: string;
}): Promise<number> {
  const id = await db.insert(
    "INSERT INTO circle_posts (circle_id, user_id, kind, body, created_at) VALUES (?, ?, ?, ?, ?)",
    input.circleId,
    input.userId,
    input.kind,
    input.body,
    Date.now(),
  );
  return Number(id);
}

export async function reportCirclePost(input: {
  circleId: string;
  postId: number | null;
  reporterId: string;
  reason: string;
}): Promise<{ ok: boolean; duplicate?: boolean }> {
  if (input.postId !== null) {
    const post = await db
      .prepare("SELECT id FROM circle_posts WHERE id = ? AND circle_id = ?")
      .get(input.postId, input.circleId);
    if (!post) return { ok: false };
  }
  if (input.postId !== null) {
    const duplicate = await db
      .prepare(
        "SELECT 1 FROM circle_reports WHERE post_id = ? AND reporter_id = ? AND status = 'open'",
      )
      .get(input.postId, input.reporterId);
    if (duplicate) return { ok: false, duplicate: true };
  }
  await db.prepare(
    "INSERT INTO circle_reports (circle_id, post_id, reporter_id, reason, status, created_at) VALUES (?, ?, ?, ?, 'open', ?)",
  ).run(input.circleId, input.postId, input.reporterId, input.reason, Date.now());
  return { ok: true };
}

export async function listCircleGoals(circleId: string) {
  const rows = await db
    .prepare("SELECT id, user_id, title, progress, updated_at FROM circle_goals WHERE circle_id = ? ORDER BY updated_at DESC LIMIT 20")
    .all(circleId) as unknown as {
      id: string;
      user_id: string;
      title: string;
      progress: number;
      updated_at: number;
    }[];
  return rows.map((row) => ({ ...row }));
}

export async function upsertCircleGoal(input: {
  circleId: string;
  userId: string;
  id?: string;
  title: string;
  progress: number;
}) {
  const now = Date.now();
  if (input.id) {
    const existing = await db
      .prepare("SELECT user_id FROM circle_goals WHERE id = ? AND circle_id = ?")
      .get(input.id, input.circleId) as { user_id: string } | undefined;
    if (!existing || existing.user_id !== input.userId) return null;
    await db.prepare("UPDATE circle_goals SET title = ?, progress = ?, updated_at = ? WHERE id = ?").run(
      input.title,
      Math.min(100, Math.max(0, input.progress)),
      now,
      input.id,
    );
    return input.id;
  }
  const id = crypto.randomUUID();
  await db.prepare(
    "INSERT INTO circle_goals (id, circle_id, user_id, title, progress, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(id, input.circleId, input.userId, input.title, Math.min(100, Math.max(0, input.progress)), now);
  return id;
}
