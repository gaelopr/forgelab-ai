import "server-only";
import path from "node:path";
import crypto from "node:crypto";
import { getDriver } from "./data";
import type { SqlDriver } from "./data";
import { REMOTE_BACKUP_MESSAGE } from "./data/types";

/**
 * Storage layer.
 *
 * OPENLEARN uses a repository-style wrapper over two SQL engines:
 * - local SQLite (node:sqlite) through src/lib/data/sqlite.ts
 * - remote PostgreSQL through src/lib/data/postgres.ts when DATABASE_URL is set
 *
 * The stores stay engine-agnostic and always await the driver.
 */
const driver = getDriver();
let initPromise: Promise<void> | null = null;

async function init(): Promise<void> {
  await driver.migrate();
  await seed(driver);
}

function ready(): Promise<void> {
  if (!initPromise) {
    initPromise = init().catch((error) => {
      initPromise = null;
      throw error;
    });
  }
  return initPromise;
}

export const db = {
  prepare(sql: string) {
    return {
      get: async (...params: unknown[]): Promise<unknown> => {
        await ready();
        return driver.get(sql, params);
      },
      all: async (...params: unknown[]): Promise<unknown[]> => {
        await ready();
        return driver.all(sql, params);
      },
      run: async (...params: unknown[]): Promise<{ changes: number }> => {
        await ready();
        return driver.run(sql, params);
      },
    };
  },
  insert: async (sql: string, ...params: unknown[]): Promise<number> => {
    await ready();
    return driver.insert(sql, params);
  },
};

export function databaseIsRemote(): boolean {
  return driver.isRemote;
}

// ---------------------------------------------------------------------------
// Passwords and sessions
// ---------------------------------------------------------------------------

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const hash = crypto.scryptSync(password, parts[1], 64);
  const expected = Buffer.from(parts[2], "hex");
  if (expected.length !== hash.length) return false;
  return crypto.timingSafeEqual(hash, expected);
}

export type Role = "student" | "educator" | "admin";
export type AgeGroup = "child" | "teen" | "adult";

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  created_at: number;
}

export async function createUser(input: {
  email: string;
  name: string;
  password: string;
  role?: Role;
  ageGroup?: AgeGroup;
  guardianEmail?: string | null;
  guardianConsentAt?: number | null;
  emailVerified?: boolean;
}): Promise<User> {
  const id = crypto.randomUUID();
  const now = Date.now();
  const email = input.email.trim().toLowerCase();
  await db.prepare(
    `INSERT INTO users
      (id, email, name, role, password_hash, created_at, email_verified, age_group, guardian_email, guardian_consent_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    email,
    input.name.trim(),
    input.role ?? "student",
    hashPassword(input.password),
    now,
    input.emailVerified ? 1 : 0,
    input.ageGroup ?? "adult",
    input.guardianEmail ?? null,
    input.guardianConsentAt ?? null,
  );
  await db.prepare(
    `INSERT INTO profiles (user_id, updated_at) VALUES (?, ?)`,
  ).run(id, now);
  return { id, email, name: input.name.trim(), role: input.role ?? "student", created_at: now };
}

export async function findUserByEmail(email: string): Promise<(User & { password_hash: string }) | null> {
  return (
    (await db
      .prepare("SELECT id, email, name, role, created_at, password_hash FROM users WHERE email = ?")
      .get(email.trim().toLowerCase()) as (User & { password_hash: string }) | undefined) ?? null
  );
}

export async function findUserById(id: string): Promise<User | null> {
  return (
    (await db.prepare("SELECT id, email, name, role, created_at FROM users WHERE id = ?").get(id) as
      | User
      | undefined) ?? null
  );
}

export async function listUsers(): Promise<User[]> {
  const rows = await db
    .prepare("SELECT id, email, name, role, created_at FROM users ORDER BY created_at ASC")
    .all() as unknown as User[];
  // Rows from SQLite have a null prototype; React can only pass plain objects
  // to Client Components, so copy each row.
  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    created_at: row.created_at,
  }));
}

export async function setUserRole(id: string, role: Role) {
  await db.prepare("UPDATE users SET role = ? WHERE id = ?").run(role, id);
}

export async function deleteUser(id: string) {
  await db.prepare("DELETE FROM users WHERE id = ?").run(id);
}

export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const expires = Date.now() + 1000 * 60 * 60 * 24 * 30;
  await db.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)").run(
    token,
    userId,
    expires,
  );
  return token;
}

export async function getSessionUser(token: string): Promise<User | null> {
  const row = await db
    .prepare(
      `SELECT u.id, u.email, u.name, u.role, u.created_at, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`,
    )
    .get(token) as (User & { expires_at: number }) | undefined;
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    await db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    return null;
  }
  return { id: row.id, email: row.email, name: row.name, role: row.role, created_at: row.created_at };
}

export async function deleteSession(token: string) {
  await db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

/** Remove expired sessions and stale expired rows during low-traffic cleanup. */
export async function pruneExpiredSessions() {
  await db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
}

/**
 * Privacy-conscious outcome measures. These are aggregate counts only; they
 * never include names, emails or free text. Activity is kept separate from
 * demonstrated mastery.
 */
async function countRows(sql: string, ...args: (string | number)[]): Promise<number> {
  const row = (await db.prepare(sql).get(...args)) as { n: number } | undefined;
  return Number(row?.n ?? 0);
}

export async function outcomeStats() {
  const attempts = await db
    .prepare("SELECT detail FROM activity WHERE kind = 'activity_attempt' ORDER BY created_at DESC LIMIT 5000")
    .all() as unknown as { detail: string | null }[];
  let practiceTotal = 0;
  let practiceCorrect = 0;
  for (const row of attempts) {
    try {
      const parsed = JSON.parse(row.detail ?? "{}") as { correct?: unknown };
      if (typeof parsed.correct === "boolean") {
        practiceTotal += 1;
        if (parsed.correct) practiceCorrect += 1;
      }
    } catch {
      // Ignore older or damaged activity detail.
    }
  }
  const reviewTotal = await countRows("SELECT COUNT(*) AS n FROM review_logs");
  const reviewRemembered = await countRows("SELECT COUNT(*) AS n FROM review_logs WHERE grade IN ('good','easy')");
  const confidenceAvg = await db
    .prepare("SELECT AVG(confidence) AS n FROM review_logs")
    .get() as { n: number | null } | undefined;
  return {
    practiceAttempts: practiceTotal,
    practiceAccuracy: practiceTotal ? Math.round((practiceCorrect / practiceTotal) * 100) : null,
    reviewsCompleted: reviewTotal,
    reviewsRemembered: reviewRemembered,
    averageConfidence: confidenceAvg?.n ? Math.round(confidenceAvg.n * 10) / 10 : null,
    projectSubmissions: await countRows("SELECT COUNT(*) AS n FROM project_submissions"),
    offlineSessions: await countRows("SELECT COUNT(*) AS n FROM activity WHERE kind = 'offline_session'"),
  };
}

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

export interface Profile {
  user_id: string;
  goal: string | null;
  experience: string | null;
  device: string | null;
  connectivity: string | null;
  minutes_per_day: number;
  ui_lang: "en" | "es";
  content_lang: "en" | "es";
  ai_lang: "en" | "es";
  low_bandwidth: number;
  font_scale: "sm" | "md" | "lg";
  dyslexia: number;
  high_contrast: number;
  reduce_motion: number;
  reading_width: "compact" | "comfortable" | "wide";
  reading_mode: "full" | "calm";
  explanation_style: "simple" | "detailed" | "visual" | "analogy" | "step" | "example";
  onboarded: number;
  updated_at: number;
}

export async function getProfile(userId: string): Promise<Profile> {
  let row = await db.prepare("SELECT * FROM profiles WHERE user_id = ?").get(userId) as
    | Profile
    | undefined;
  if (!row) {
    await db.prepare("INSERT INTO profiles (user_id, updated_at) VALUES (?, ?)").run(userId, Date.now());
    row = await db.prepare("SELECT * FROM profiles WHERE user_id = ?").get(userId) as unknown as Profile;
  }
  // Copy into a plain object: SQLite rows have a null prototype and cannot be
  // passed to Client Components.
  return {
    user_id: row.user_id,
    goal: row.goal,
    experience: row.experience,
    device: row.device,
    connectivity: row.connectivity,
    minutes_per_day: row.minutes_per_day,
    ui_lang: row.ui_lang,
    content_lang: row.content_lang,
    ai_lang: row.ai_lang,
    low_bandwidth: row.low_bandwidth,
    font_scale: row.font_scale,
    dyslexia: row.dyslexia,
    high_contrast: row.high_contrast,
    reduce_motion: row.reduce_motion,
    reading_width: row.reading_width ?? "comfortable",
    reading_mode: row.reading_mode ?? "full",
    explanation_style: row.explanation_style ?? "simple",
    onboarded: row.onboarded,
    updated_at: row.updated_at,
  };
}

export async function updateProfile(userId: string, patch: Partial<Profile>) {
  const allowed: (keyof Profile)[] = [
    "goal",
    "experience",
    "device",
    "connectivity",
    "minutes_per_day",
    "ui_lang",
    "content_lang",
    "ai_lang",
    "low_bandwidth",
    "font_scale",
    "dyslexia",
    "high_contrast",
    "reduce_motion",
    "reading_width",
    "reading_mode",
    "explanation_style",
    "onboarded",
  ];
  const sets: string[] = [];
  const values: (string | number | null)[] = [];
  for (const key of allowed) {
    if (key in patch) {
      sets.push(`${key} = ?`);
      values.push(patch[key] as string | number | null);
    }
  }
  if (!sets.length) return;
  sets.push("updated_at = ?");
  values.push(Date.now(), userId);
  await db.prepare(`UPDATE profiles SET ${sets.join(", ")} WHERE user_id = ?`).run(...values);
}

// ---------------------------------------------------------------------------
// Enrollments and progress
// ---------------------------------------------------------------------------

export async function enroll(userId: string, pathId: string) {
  await db.prepare(
    "INSERT INTO enrollments (user_id, path_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
  ).run(userId, pathId, Date.now());
}

export async function unenroll(userId: string, pathId: string) {
  await db.prepare("DELETE FROM enrollments WHERE user_id = ? AND path_id = ?").run(userId, pathId);
}

export async function getEnrollments(userId: string): Promise<string[]> {
  return (
    await db
      .prepare("SELECT path_id FROM enrollments WHERE user_id = ? ORDER BY created_at DESC")
      .all(userId) as unknown as { path_id: string }[]
  ).map((r) => r.path_id);
}

export interface ProgressRow {
  user_id: string;
  milestone_id: string;
  path_id: string;
  project_id: string;
  status: "in_progress" | "completed";
  score: number;
  evidence: string | null;
  reflection: string | null;
  updated_at: number;
  synced_at: number | null;
}

export async function getProgress(userId: string): Promise<ProgressRow[]> {
  return await db
    .prepare("SELECT * FROM milestone_progress WHERE user_id = ?")
    .all(userId) as unknown as ProgressRow[];
}

export async function getMilestoneProgress(userId: string, milestoneId: string): Promise<ProgressRow | null> {
  return (
    (await db
      .prepare("SELECT * FROM milestone_progress WHERE user_id = ? AND milestone_id = ?")
      .get(userId, milestoneId) as ProgressRow | undefined) ?? null
  );
}

/**
 * Conflict resolution: the newest edit wins. When a local record arrives that
 * is older than the stored one we keep the server record and log the conflict
 * so the student can see what happened.
 */
export async function saveProgress(row: Omit<ProgressRow, "synced_at">): Promise<{
  applied: boolean;
  conflict: boolean;
}> {
  const existing = await getMilestoneProgress(row.user_id, row.milestone_id);
  const incomingTime = row.updated_at;
  if (existing && existing.updated_at > incomingTime) {
    await db.prepare(
      "INSERT INTO sync_conflicts (user_id, milestone_id, local_json, server_json, created_at) VALUES (?, ?, ?, ?, ?)",
    ).run(
      row.user_id,
      row.milestone_id,
      JSON.stringify(row),
      JSON.stringify(existing),
      Date.now(),
    );
    return { applied: false, conflict: true };
  }
  await db.prepare(
    `INSERT INTO milestone_progress
      (user_id, milestone_id, path_id, project_id, status, score, evidence, reflection, updated_at, synced_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, milestone_id) DO UPDATE SET
       status = excluded.status,
       score = excluded.score,
       evidence = excluded.evidence,
       reflection = excluded.reflection,
       updated_at = excluded.updated_at,
       synced_at = excluded.synced_at`,
  ).run(
    row.user_id,
    row.milestone_id,
    row.path_id,
    row.project_id,
    row.status,
    row.score,
    row.evidence,
    row.reflection,
    incomingTime,
    Date.now(),
  );
  return { applied: true, conflict: false };
}

// ---------------------------------------------------------------------------
// Activity, portfolio, feedback
// ---------------------------------------------------------------------------

export async function logActivity(
  userId: string,
  kind: string,
  detail?: string,
  pathId?: string,
) {
  await db.prepare(
    "INSERT INTO activity (user_id, kind, path_id, detail, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(userId, kind, pathId ?? null, detail ?? null, Date.now());
}

export async function getActivity(userId: string, limit = 12) {
  return await db
    .prepare("SELECT * FROM activity WHERE user_id = ? ORDER BY created_at DESC LIMIT ?")
    .all(userId, limit) as unknown as {
    id: number;
    kind: string;
    path_id: string | null;
    detail: string | null;
    created_at: number;
  }[];
}

export interface PortfolioEntry {
  id: string;
  user_id: string;
  path_id: string;
  project_id: string;
  title: string;
  summary: string | null;
  reflection: string | null;
  deliverable: string | null;
  skills: string | null;
  is_public: number;
  created_at: number;
  updated_at: number;
}

export async function listPortfolio(userId: string): Promise<PortfolioEntry[]> {
  return await db
    .prepare("SELECT * FROM portfolio WHERE user_id = ? ORDER BY updated_at DESC")
    .all(userId) as unknown as PortfolioEntry[];
}

export async function getPortfolioEntry(id: string): Promise<PortfolioEntry | null> {
  return (
    (await db.prepare("SELECT * FROM portfolio WHERE id = ?").get(id) as PortfolioEntry | undefined) ??
    null
  );
}

export async function upsertPortfolio(
  userId: string,
  input: {
    id: string;
    path_id: string;
    project_id: string;
    title: string;
    summary: string;
    reflection: string;
    deliverable: string;
    skills: string;
    is_public: number;
  },
) {
  const existing = await getPortfolioEntry(input.id);
  const now = Date.now();
  if (existing && existing.user_id !== userId) throw new Error("forbidden");
  if (existing) {
    await db.prepare(
      `UPDATE portfolio SET summary = ?, reflection = ?, deliverable = ?, is_public = ?, updated_at = ? WHERE id = ?`,
    ).run(input.summary, input.reflection, input.deliverable, input.is_public, now, input.id);
  } else {
    await db.prepare(
      `INSERT INTO portfolio (id, user_id, path_id, project_id, title, summary, reflection, deliverable, skills, is_public, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      input.id,
      userId,
      input.path_id,
      input.project_id,
      input.title,
      input.summary,
      input.reflection,
      input.deliverable,
      input.skills,
      input.is_public,
      now,
      now,
    );
  }
}

export async function addFeedback(input: {
  educator_id: string;
  student_id: string;
  milestone_id?: string;
  message: string;
}) {
  await db.prepare(
    "INSERT INTO feedback (educator_id, student_id, milestone_id, message, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(
    input.educator_id,
    input.student_id,
    input.milestone_id ?? null,
    input.message,
    Date.now(),
  );
}

export async function getFeedbackFor(userId: string) {
  return await db
    .prepare(
      `SELECT f.*, u.name AS educator_name FROM feedback f
       JOIN users u ON u.id = f.educator_id
       WHERE f.student_id = ? ORDER BY f.created_at DESC LIMIT 20`,
    )
    .all(userId) as unknown as {
    id: number;
    message: string;
    milestone_id: string | null;
    educator_name: string;
    created_at: number;
  }[];
}

// ---------------------------------------------------------------------------
// Aggregates for impact and educator views (no personal data in impact)
// ---------------------------------------------------------------------------

export async function impactStats() {
  const completed = await countRows("SELECT COUNT(*) AS n FROM milestone_progress WHERE status = 'completed'");
  const lessonsStarted = await countRows("SELECT COUNT(*) AS n FROM milestone_progress");
  return {
    learners: await countRows("SELECT COUNT(*) AS n FROM users WHERE role = 'student'"),
    activeLearners: await countRows(
      "SELECT COUNT(DISTINCT user_id) AS n FROM activity WHERE created_at > ?",
      Date.now() - 1000 * 60 * 60 * 24 * 30,
    ),
    enrollments: await countRows("SELECT COUNT(*) AS n FROM enrollments"),
    lessonsStarted,
    milestonesCompleted: completed,
    projectsCompleted: await countRows("SELECT COUNT(*) AS n FROM portfolio"),
    publicProjects: await countRows("SELECT COUNT(*) AS n FROM portfolio WHERE is_public = 1"),
    offlineSessions: await countRows("SELECT COUNT(*) AS n FROM activity WHERE kind = 'offline_session'"),
    projectsStarted: await countRows("SELECT COUNT(DISTINCT project_id) AS n FROM milestone_progress"),
  };
}

export async function milestoneStats() {
  return await db
    .prepare(
      `SELECT milestone_id,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
        COUNT(*) AS started
       FROM milestone_progress GROUP BY milestone_id`,
    )
    .all() as unknown as { milestone_id: string; completed: number; started: number }[];
}

export async function cohortRows() {
  return await db
    .prepare(
      `SELECT u.id, u.name, u.email,
        (SELECT COUNT(*) FROM milestone_progress p WHERE p.user_id = u.id AND p.status = 'completed') AS completed,
        (SELECT COUNT(*) FROM milestone_progress p WHERE p.user_id = u.id) AS started,
        (SELECT MAX(created_at) FROM activity a WHERE a.user_id = u.id) AS last_active
       FROM users u WHERE u.role = 'student' ORDER BY u.name ASC`,
    )
    .all() as unknown as {
    id: string;
    name: string;
    email: string;
    completed: number;
    started: number;
    last_active: number | null;
  }[];
}

// ---------------------------------------------------------------------------
// Demo seed (clearly labelled on the login screen)
// ---------------------------------------------------------------------------

/** Demo accounts are for development, tests and explicit demo deployments. */
export function demoSeedEnabled(): boolean {
  const flag = (process.env.SEED_DEMO_DATA || "").trim().toLowerCase();
  if (flag === "true") return true;
  if (flag === "false") return false;
  return process.env.NODE_ENV !== "production";
}

async function seed(database: SqlDriver) {
  const countRow = (await database.get("SELECT COUNT(*) AS n FROM users", [])) as { n: number } | undefined;
  const count = Number(countRow?.n ?? 0);
  if (count > 0 || !demoSeedEnabled()) return;

  const now = Date.now();
  const insertUser =
    "INSERT INTO users (id, email, name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)";
  const insertProfile =
    "INSERT INTO profiles (user_id, goal, experience, device, connectivity, minutes_per_day, ui_lang, content_lang, ai_lang, low_bandwidth, onboarded, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'en', 'en', 'en', ?, 1, ?)";

  const studentId = "demo-student";
  await database.run(insertUser, [
    studentId,
    "demo@openlearn.app",
    "Amara Demo",
    "student",
    hashPassword("demo1234"),
    now - 1000 * 60 * 60 * 24 * 12,
  ]);
  await database.run(insertProfile, [studentId, "career", "some", "android", "limited", 20, 1, now]);
  const educatorId = "demo-educator";
  await database.run(insertUser, [
    educatorId,
    "educator@openlearn.app",
    "Ms. Rivera (demo educator)",
    "educator",
    hashPassword("educator1234"),
    now - 1000 * 60 * 60 * 24 * 40,
  ]);
  await database.run(insertProfile, [educatorId, null, null, null, null, 0, 0, now]);
  const adminId = "demo-admin";
  await database.run(insertUser, [
    adminId,
    "admin@openlearn.app",
    "Admin (demo)",
    "admin",
    hashPassword("admin1234"),
    now - 1000 * 60 * 60 * 24 * 60,
  ]);
  await database.run(insertProfile, [adminId, null, null, null, null, 0, 0, now]);

  await database.run("INSERT INTO enrollments (user_id, path_id, created_at) VALUES (?, ?, ?)", [
    studentId,
    "python-expense-tracker",
    now - 1000 * 60 * 60 * 24 * 11,
  ]);

  const progressSql =
    "INSERT INTO milestone_progress (user_id, milestone_id, path_id, project_id, status, score, reflection, updated_at, synced_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
  await database.run(progressSql, [
    studentId,
    "py-m1",
    "python-expense-tracker",
    "py-expense-tracker",
    "completed",
    100,
    "I used float for money and saw why rounding errors happen.",
    now - 1000 * 60 * 60 * 24 * 9,
    now,
  ]);
  await database.run(progressSql, [
    studentId,
    "py-m2",
    "python-expense-tracker",
    "py-expense-tracker",
    "completed",
    100,
    "Functions made the menu easier to read.",
    now - 1000 * 60 * 60 * 24 * 6,
    now,
  ]);
  await database.run(
    "INSERT INTO activity (user_id, kind, path_id, detail, created_at) VALUES (?, ?, ?, ?, ?)",
    [studentId, "milestone_completed", "python-expense-tracker", "py-m2", now - 1000 * 60 * 60 * 24 * 6],
  );
  await database.run(
    "INSERT INTO activity (user_id, kind, path_id, detail, created_at) VALUES (?, 'offline_session', 'python-expense-tracker', 'Read milestone py-m3 without a connection', ?)",
    [studentId, now - 1000 * 60 * 60 * 24 * 2],
  );
}

// ---------------------------------------------------------------------------
// Account security: email verification, password reset and guardian consent
// ---------------------------------------------------------------------------

export type AuthTokenKind = "verify_email" | "reset_password";

export interface AccountSecurity {
  email_verified: number;
  age_group: AgeGroup;
  guardian_email: string | null;
  guardian_consent_at: number | null;
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function getAccountSecurity(userId: string): Promise<AccountSecurity> {
  const row = await db
    .prepare("SELECT email_verified, age_group, guardian_email, guardian_consent_at FROM users WHERE id = ?")
    .get(userId) as AccountSecurity | undefined;
  return {
    email_verified: row?.email_verified ?? 0,
    age_group: (row?.age_group as AgeGroup | undefined) ?? "adult",
    guardian_email: row?.guardian_email ?? null,
    guardian_consent_at: row?.guardian_consent_at ?? null,
  };
}

export async function createAuthToken(userId: string, kind: AuthTokenKind, ttlMs: number): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const now = Date.now();
  await db.prepare(
    "INSERT INTO auth_tokens (token_hash, user_id, kind, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(hashToken(token), userId, kind, now + ttlMs, now);
  return token;
}

/** Returns the user id for a valid unused token and marks it as used. */
export async function consumeAuthToken(token: string, kind: AuthTokenKind): Promise<string | null> {
  if (!token) return null;
  const hash = hashToken(token);
  const row = await db
    .prepare("SELECT user_id, expires_at, used_at FROM auth_tokens WHERE token_hash = ? AND kind = ?")
    .get(hash, kind) as { user_id: string; expires_at: number; used_at: number | null } | undefined;
  if (!row || row.used_at || row.expires_at < Date.now()) return null;
  await db.prepare("UPDATE auth_tokens SET used_at = ? WHERE token_hash = ?").run(Date.now(), hash);
  return row.user_id;
}

export async function setEmailVerified(userId: string) {
  await db.prepare("UPDATE users SET email_verified = 1 WHERE id = ?").run(userId);
}

export async function updatePassword(userId: string, password: string) {
  await db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(password), userId);
}

export async function deleteSessionsForUser(userId: string) {
  await db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
}

// ---------------------------------------------------------------------------
// Classes: educators create a class, students join with a code, educators assign work
// ---------------------------------------------------------------------------

export interface ClassRow {
  id: string;
  name: string;
  educator_id: string;
  join_code: string;
  created_at: number;
}

export interface ClassSummary extends ClassRow {
  members: number;
  assignments: number;
}

const JOIN_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function newJoinCode(): string {
  const bytes = crypto.randomBytes(6);
  return Array.from(bytes, (b) => JOIN_ALPHABET[b % JOIN_ALPHABET.length]).join("");
}

export async function createClass(educatorId: string, name: string): Promise<ClassRow> {
  const id = crypto.randomUUID();
  const now = Date.now();
  let code = newJoinCode();
  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (!await db.prepare("SELECT 1 AS x FROM classes WHERE join_code = ?").get(code)) break;
    code = newJoinCode();
  }
  await db.prepare(
    "INSERT INTO classes (id, name, educator_id, join_code, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(id, name, educatorId, code, now);
  return { id, name, educator_id: educatorId, join_code: code, created_at: now };
}

export async function listClassesForEducator(educatorId: string): Promise<ClassSummary[]> {
  return await db
    .prepare(
      `SELECT c.*,
        (SELECT COUNT(*) FROM class_members m WHERE m.class_id = c.id) AS members,
        (SELECT COUNT(*) FROM class_assignments a WHERE a.class_id = c.id) AS assignments
       FROM classes c WHERE c.educator_id = ? ORDER BY c.created_at DESC`,
    )
    .all(educatorId) as unknown as ClassSummary[];
}

export async function listClassesForStudent(userId: string): Promise<(ClassRow & { educator_name: string })[]> {
  return await db
    .prepare(
      `SELECT c.*, u.name AS educator_name FROM classes c
       JOIN class_members m ON m.class_id = c.id
       JOIN users u ON u.id = c.educator_id
       WHERE m.user_id = ? ORDER BY m.joined_at DESC`,
    )
    .all(userId) as unknown as (ClassRow & { educator_name: string })[];
}

export async function joinClass(
  userId: string,
  rawCode: string,
): Promise<{ ok: boolean; already?: boolean; classId?: string; error?: string }> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { ok: false, error: "Enter a class code." };
  const row = await db.prepare("SELECT id FROM classes WHERE join_code = ?").get(code) as
    | { id: string }
    | undefined;
  if (!row) return { ok: false, error: "Class code not found." };
  const existing = await db
    .prepare("SELECT 1 AS x FROM class_members WHERE class_id = ? AND user_id = ?")
    .get(row.id, userId);
  if (existing) return { ok: true, already: true, classId: row.id };
  await db.prepare("INSERT INTO class_members (class_id, user_id, joined_at) VALUES (?, ?, ?)").run(
    row.id,
    userId,
    Date.now(),
  );
  return { ok: true, classId: row.id };
}

export async function getOwnedClass(classId: string, educatorId: string): Promise<ClassRow | null> {
  return (
    (await db
      .prepare("SELECT * FROM classes WHERE id = ? AND educator_id = ?")
      .get(classId, educatorId) as ClassRow | undefined) ?? null
  );
}

export interface ClassAssignmentRow {
  id: string;
  class_id: string;
  path_id: string;
  milestone_id: string | null;
  note: string | null;
  due_at: number | null;
  created_at: number;
}

export async function addClassAssignment(input: {
  classId: string;
  pathId: string;
  milestoneId?: string | null;
  note?: string | null;
  dueAt?: number | null;
}): Promise<string> {
  const id = crypto.randomUUID();
  await db.prepare(
    `INSERT INTO class_assignments (id, class_id, path_id, milestone_id, note, due_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.classId,
    input.pathId,
    input.milestoneId ?? null,
    input.note ?? null,
    input.dueAt ?? null,
    Date.now(),
  );
  return id;
}

export async function listClassAssignments(classId: string): Promise<ClassAssignmentRow[]> {
  return await db
    .prepare("SELECT * FROM class_assignments WHERE class_id = ? ORDER BY created_at DESC")
    .all(classId) as unknown as ClassAssignmentRow[];
}

export interface StudentAssignment extends ClassAssignmentRow {
  class_name: string;
  completed: number;
}

export async function getStudentAssignments(userId: string): Promise<StudentAssignment[]> {
  return await db
    .prepare(
      `SELECT a.*, c.name AS class_name,
        CASE WHEN a.milestone_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM milestone_progress p
          WHERE p.user_id = ? AND p.milestone_id = a.milestone_id AND p.status = 'completed'
        ) THEN 1 ELSE 0 END AS completed
       FROM class_assignments a
       JOIN classes c ON c.id = a.class_id
       JOIN class_members m ON m.class_id = c.id AND m.user_id = ?
       ORDER BY a.created_at DESC`,
    )
    .all(userId, userId) as unknown as StudentAssignment[];
}

export async function listClassStudents(classId: string) {
  return await db
    .prepare(
      `SELECT u.id, u.name, u.email,
        (SELECT COUNT(*) FROM milestone_progress p WHERE p.user_id = u.id AND p.status = 'completed') AS completed,
        (SELECT COUNT(*) FROM milestone_progress p WHERE p.user_id = u.id) AS started,
        (SELECT MAX(created_at) FROM activity a WHERE a.user_id = u.id) AS last_active
       FROM class_members m JOIN users u ON u.id = m.user_id
       WHERE m.class_id = ? ORDER BY u.name ASC`,
    )
    .all(classId) as unknown as {
    id: string;
    name: string;
    email: string;
    completed: number;
    started: number;
    last_active: number | null;
  }[];
}

// ---------------------------------------------------------------------------
// Operations: retention and backups
// ---------------------------------------------------------------------------

export async function runRetention(now = Date.now()) {
  const day = 1000 * 60 * 60 * 24;
  const remove = async (sql: string, ...args: number[]) =>
    Number((await db.prepare(sql).run(...args)).changes ?? 0);
  const removed = {
    sessions: await remove("DELETE FROM sessions WHERE expires_at < ?", now),
    authTokens: await remove(
      "DELETE FROM auth_tokens WHERE expires_at < ? OR (used_at IS NOT NULL AND used_at < ?)",
      now,
      now - 30 * day,
    ),
    syncConflicts: await remove("DELETE FROM sync_conflicts WHERE created_at < ?", now - 90 * day),
    tutorMessages: await remove("DELETE FROM tutor_messages WHERE created_at < ?", now - 180 * day),
    oldActivity: await remove(
      "DELETE FROM activity WHERE kind = 'activity_attempt' AND created_at < ?",
      now - 180 * day,
    ),
    rateLimits: await remove("DELETE FROM rate_limits WHERE reset_at < ?", now),
  };
  return removed;
}

export function backupDir(): string {
  return process.env.BACKUP_DIR || path.join(process.cwd(), ".data", "backups");
}

export function backupDatabase(): Promise<{ file: string; bytes: number }> {
  if (databaseIsRemote()) throw new Error(REMOTE_BACKUP_MESSAGE);
  if ((process.env.DATABASE_PATH || "").trim() === ":memory:") {
    throw new Error("Cannot back up an in-memory database.");
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  return driver.backup(path.join(backupDir(), `openlearn-${stamp}.db`));
}
