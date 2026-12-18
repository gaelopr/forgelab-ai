import "server-only";
import crypto from "node:crypto";
import { db } from "./db";
import { paths } from "@/content";
import { findMilestone } from "./curriculum";
import { OPPORTUNITY_META, OPPORTUNITIES, type OpportunityCategory, type OpportunityItem, type OpportunityLevel } from "@/content/opportunities";

// ---------------------------------------------------------------------------
// Content review workflow
// ---------------------------------------------------------------------------

export type ReviewStatus = "draft" | "ai_generated" | "under_review" | "approved" | "needs_revision" | "published" | "archived";
export const REVIEW_STATUSES: ReviewStatus[] = ["draft", "ai_generated", "under_review", "approved", "needs_revision", "published", "archived"];

export type ContentQuality = {
  objectives_clear: boolean;
  explanation_understandable: boolean;
  examples_accurate: boolean;
  activities_aligned: boolean;
  difficulty_appropriate: boolean;
  prerequisites_identified: boolean;
  assessment_meaningful: boolean;
  sources_provided: boolean;
};

export interface ContentReviewRow {
  content_type: "path" | "milestone";
  content_id: string;
  path_id: string;
  title_en: string;
  title_es: string;
  version: number;
  status: ReviewStatus;
  reviewer_id: string | null;
  reviewer_name: string | null;
  review_notes: string | null;
  reviewed_at: number | null;
  updated_at: number | null;
  content_quality: ContentQuality;
}

interface StoredReview {
  content_type: string;
  content_id: string;
  version: number;
  status: ReviewStatus;
  reviewer_id: string | null;
  reviewer_name?: string | null;
  review_notes: string | null;
  reviewed_at: number | null;
  updated_at: number;
  content_quality: ContentQuality;
}

export async function contentReviewRows(): Promise<ContentReviewRow[]> {
  const stored = new Map<string, StoredReview>();
  const rows = await db
    .prepare(
      `SELECT r.*, u.name AS reviewer_name FROM content_reviews r
       LEFT JOIN users u ON u.id = r.reviewer_id`,
    )
    .all() as unknown as StoredReview[];
  for (const row of rows) stored.set(`${row.content_type}:${row.content_id}`, { ...row });

  const output: ContentReviewRow[] = [];
  for (const path of paths) {
    const pathStored = stored.get(`path:${path.id}`);
    output.push({
      content_type: "path",
      content_id: path.id,
      path_id: path.id,
      title_en: path.title.en,
      title_es: path.title.es ?? path.title.en,
      version: pathStored?.version ?? path.meta?.version ?? 1,
      status: pathStored?.status ?? "draft",
      reviewer_id: pathStored?.reviewer_id ?? null,
      reviewer_name: pathStored?.reviewer_name ?? null,
      review_notes: pathStored?.review_notes ?? null,
      reviewed_at: pathStored?.reviewed_at ?? null,
      updated_at: pathStored?.updated_at ?? null,
      content_quality: pathStored?.content_quality ?? {
        objectives_clear: false,
        explanation_understandable: false,
        examples_accurate: false,
        activities_aligned: false,
        difficulty_appropriate: false,
        prerequisites_identified: false,
        assessment_meaningful: false,
        sources_provided: false,
      },
    });
    for (const stage of path.stages) {
      for (const milestone of stage.project.milestones) {
        const itemStored = stored.get(`milestone:${milestone.id}`);
        output.push({
          content_type: "milestone",
          content_id: milestone.id,
          path_id: path.id,
          title_en: milestone.title.en,
          title_es: milestone.title.es ?? milestone.title.en,
          version: itemStored?.version ?? milestone.meta?.version ?? 1,
          status: itemStored?.status ?? "draft",
          reviewer_id: itemStored?.reviewer_id ?? null,
          reviewer_name: itemStored?.reviewer_name ?? null,
          review_notes: itemStored?.review_notes ?? null,
          reviewed_at: itemStored?.reviewed_at ?? null,
          updated_at: itemStored?.updated_at ?? null,
          content_quality: itemStored?.content_quality ?? {
            objectives_clear: false,
            explanation_understandable: false,
            examples_accurate: false,
            activities_aligned: false,
            difficulty_appropriate: false,
            prerequisites_identified: false,
            assessment_meaningful: false,
            sources_provided: false,
          },
        });
      }
    }
  }
  return output;
}

export async function approvedReviewMap(): Promise<Map<string, ContentReviewRow>> {
  const map = new Map<string, ContentReviewRow>();
  for (const row of await contentReviewRows()) {
    if (row.status === "approved") map.set(`${row.content_type}:${row.content_id}`, row);
  }
  return map;
}

export async function saveContentReview(input: {
  contentType: "path" | "milestone";
  contentId: string;
  status: ReviewStatus;
  notes: string;
  reviewerId: string;
  contentQuality?: ContentQuality;
}): Promise<ContentReviewRow | null> {
  if (!REVIEW_STATUSES.includes(input.status)) return null;
  let version = 1;
  if (input.contentType === "path") {
    const path = paths.find((item) => item.id === input.contentId);
    if (!path) return null;
    version = path.meta?.version ?? 1;
  } else {
    const found = findMilestone(input.contentId);
    if (!found) return null;
    version = found.milestone.meta?.version ?? 1;
  }
  const now = Date.now();
  const existing = await db
    .prepare("SELECT reviewed_at, status, reviewer_id FROM content_reviews WHERE content_type = ? AND content_id = ?")
    .get(input.contentType, input.contentId) as { reviewed_at: number | null; status: ReviewStatus | null; reviewer_id: string | null } | undefined;
  let reviewedAt: number | null = null;
  if (input.status === "approved") {
    reviewedAt = now;
  } else if (input.status === "needs_revision") {
    reviewedAt = now;
  } else if (input.status === "published") {
    reviewedAt = now;
  } else if (input.status === "archived") {
    reviewedAt = now;
  } else {
    // draft or ai_generated: keep existing or null
    reviewedAt = existing?.reviewed_at ?? null;
  }
  await db.prepare(
    `INSERT INTO content_reviews
       (content_type, content_id, version, status, reviewer_id, review_notes, reviewed_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(content_type, content_id) DO UPDATE SET
       version = excluded.version,
       status = excluded.status,
       reviewer_id = excluded.reviewer_id,
       review_notes = excluded.review_notes,
       reviewed_at = excluded.reviewed_at,
       updated_at = excluded.updated_at`,
  ).run(
    input.contentType,
    input.contentId,
    version,
    input.status,
    input.reviewerId,
    input.notes || null,
    reviewedAt,
    now,
  );
  return (
    (await contentReviewRows()).find(
      (row) => row.content_type === input.contentType && row.content_id === input.contentId,
    ) ?? null
  );
}

// ---------------------------------------------------------------------------
// Circle moderation
// ---------------------------------------------------------------------------

export interface ModerationReport {
  id: number;
  circle_id: string;
  circle_name: string;
  post_id: number | null;
  post_body: string | null;
  post_author: string | null;
  post_hidden: number | null;
  reporter_id: string;
  reason: string;
  status: "open" | "resolved" | "dismissed";
  moderator_action: string | null;
  resolution_notes: string | null;
  resolved_at: number | null;
  created_at: number;
}

export async function listModerationReports(limit = 60): Promise<ModerationReport[]> {
  const rows = await db
    .prepare(
      `SELECT r.id, r.circle_id, c.name AS circle_name, r.post_id, p.body AS post_body,
              u.name AS post_author, p.hidden AS post_hidden, r.reporter_id, r.reason,
              r.status, r.moderator_action, r.resolution_notes, r.resolved_at, r.created_at
       FROM circle_reports r
       JOIN circles c ON c.id = r.circle_id
       LEFT JOIN circle_posts p ON p.id = r.post_id
       LEFT JOIN users u ON u.id = p.user_id
       ORDER BY CASE WHEN r.status = 'open' THEN 0 ELSE 1 END, r.created_at DESC
       LIMIT ?`,
    )
    .all(limit) as unknown as ModerationReport[];
  return rows.map((row) => ({
    ...row,
    post_author: row.post_author ? shortName(row.post_author) : null,
  }));
}

function shortName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Learner";
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0];
}

export async function moderateReport(input: {
  reportId: number;
  action: "remove_post" | "restore_post" | "resolve" | "dismiss";
  notes: string;
  moderatorId: string;
}): Promise<ModerationReport | null> {
  const report = await db.prepare("SELECT * FROM circle_reports WHERE id = ?").get(input.reportId) as
    | { id: number; post_id: number | null; circle_id: string }
    | undefined;
  if (!report) return null;
  const now = Date.now();
  const status = input.action === "dismiss" ? "dismissed" : input.action === "resolve" ? "resolved" : "resolved";
  if ((input.action === "remove_post" || input.action === "restore_post") && report.post_id) {
    const post = await db
      .prepare("SELECT id FROM circle_posts WHERE id = ? AND circle_id = ?")
      .get(report.post_id, report.circle_id);
    if (post) {
      const hidden = input.action === "remove_post" ? 1 : 0;
      await db.prepare("UPDATE circle_posts SET hidden = ? WHERE id = ?").run(hidden, report.post_id);
    }
  }
  await db.prepare(
    `UPDATE circle_reports
     SET status = ?, moderator_id = ?, moderator_action = ?, resolution_notes = ?, resolved_at = ?
     WHERE id = ?`,
  ).run(status, input.moderatorId, input.action, input.notes || null, now, input.reportId);
  return (await listModerationReports(200)).find((item) => item.id === input.reportId) ?? null;
}

// ---------------------------------------------------------------------------
// Opportunity management
// ---------------------------------------------------------------------------

export type OpportunityAdminStatus = "verified" | "unverified" | "archived";
export const OPPORTUNITY_STATUSES: OpportunityAdminStatus[] = ["verified", "unverified", "archived"];

export interface OpportunityOverride {
  opportunity_id: string;
  status: OpportunityAdminStatus;
  deadline_override_en: string | null;
  deadline_override_es: string | null;
  deadline_iso: string | null;
  last_verified_at: number | null;
  review_notes: string | null;
  updated_by: string | null;
  updated_at: number;
}

export interface OpportunityRecordRow {
  id: string;
  name: string;
  organization: string;
  url: string;
  category: OpportunityCategory;
  country_en: string;
  country_es: string;
  type_en: string;
  type_es: string;
  eligibility_en: string;
  eligibility_es: string;
  requirements_en: string;
  requirements_es: string;
  deadline_en: string;
  deadline_es: string;
  deadline_iso: string | null;
  coverage_en: string;
  coverage_es: string;
  verified_at: number | null;
  status: OpportunityAdminStatus;
  meta_json: string;
  created_at: number;
  updated_at: number;
}

export async function listOpportunityOverrides(): Promise<OpportunityOverride[]> {
  const rows = await db.prepare("SELECT * FROM opportunity_overrides").all() as unknown as OpportunityOverride[];
  return rows.map((row) => ({ ...row }));
}

export async function listOpportunityRecords(): Promise<OpportunityRecordRow[]> {
  const rows = await db
    .prepare("SELECT * FROM opportunity_records ORDER BY updated_at DESC")
    .all() as unknown as OpportunityRecordRow[];
  return rows.map((row) => ({ ...row }));
}

export async function saveOpportunityOverride(input: {
  opportunityId: string;
  status: OpportunityAdminStatus;
  deadlineEn: string;
  deadlineEs: string;
  deadlineIso: string;
  notes: string;
  verifyNow: boolean;
  adminId: string;
}): Promise<OpportunityOverride | null> {
  if (!OPPORTUNITIES.some((item) => item.id === input.opportunityId)) return null;
  if (!OPPORTUNITY_STATUSES.includes(input.status)) return null;
  const now = Date.now();
  const existing = (await listOpportunityOverrides()).find((row) => row.opportunity_id === input.opportunityId);
  const verifiedAt = input.verifyNow ? now : existing?.last_verified_at ?? null;
  await db.prepare(
    `INSERT INTO opportunity_overrides
       (opportunity_id, status, deadline_override_en, deadline_override_es, deadline_iso,
        last_verified_at, review_notes, updated_by, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(opportunity_id) DO UPDATE SET
       status = excluded.status,
       deadline_override_en = excluded.deadline_override_en,
       deadline_override_es = excluded.deadline_override_es,
       deadline_iso = excluded.deadline_iso,
       last_verified_at = excluded.last_verified_at,
       review_notes = excluded.review_notes,
       updated_by = excluded.updated_by,
       updated_at = excluded.updated_at`,
  ).run(
    input.opportunityId,
    input.status,
    input.deadlineEn || null,
    input.deadlineEs || null,
    input.deadlineIso || null,
    verifiedAt,
    input.notes || null,
    input.adminId,
    now,
  );
  return (await listOpportunityOverrides()).find((row) => row.opportunity_id === input.opportunityId) ?? null;
}

export async function saveOpportunityRecord(input: {
  id?: string;
  name: string;
  organization: string;
  url: string;
  category: OpportunityCategory;
  countryEn: string;
  countryEs: string;
  typeEn: string;
  typeEs: string;
  eligibilityEn: string;
  eligibilityEs: string;
  requirementsEn: string;
  requirementsEs: string;
  deadlineEn: string;
  deadlineEs: string;
  deadlineIso: string;
  coverageEn: string;
  coverageEs: string;
  categoryMeta?: {
    ageMin?: number | null;
    ageMax?: number | null;
    levels?: OpportunityLevel[];
    interests?: string[];
    countryCodes?: string[] | "multiple";
    coverageType?: "full" | "partial" | "varies";
  };
  status: OpportunityAdminStatus;
  verifyNow: boolean;
  adminId: string;
}): Promise<OpportunityRecordRow | null> {
  const url = input.url.trim();
  if (!/^https:\/\/[^\s]+$/i.test(url)) return null;
  if (
    !input.name.trim() ||
    !input.organization.trim() ||
    !input.countryEn.trim() ||
    !input.countryEs.trim() ||
    !input.eligibilityEn.trim() ||
    !input.eligibilityEs.trim() ||
    !input.requirementsEn.trim() ||
    !input.requirementsEs.trim() ||
    !input.coverageEn.trim() ||
    !input.coverageEs.trim() ||
    !input.deadlineEn.trim() ||
    !input.deadlineEs.trim()
  ) {
    return null;
  }
  if (input.deadlineIso && !/^\d{4}-\d{2}-\d{2}$/.test(input.deadlineIso)) return null;
  const now = Date.now();
  const id = input.id || `custom-${crypto.randomUUID()}`;
  const existing = input.id
    ? ((await listOpportunityRecords()).find((row) => row.id === input.id) ?? null)
    : null;
  if (input.id && !existing) return null;
  const category = input.category;
  const meta = {
    category,
    countryCodes: input.categoryMeta?.countryCodes ?? "multiple",
    ageMin: input.categoryMeta?.ageMin ?? null,
    ageMax: input.categoryMeta?.ageMax ?? null,
    levels: input.categoryMeta?.levels ?? [],
    interests: input.categoryMeta?.interests ?? [],
    coverageType: input.categoryMeta?.coverageType ?? "varies",
    language: { en: "", es: "" },
    costs: { en: "", es: "" },
    process: { en: "", es: "" },
  };
  const verifiedAt = input.verifyNow
    ? now
    : existing?.verified_at ?? null;
  const status: OpportunityAdminStatus =
    input.verifyNow && input.status === "archived" ? "archived" : input.status;
  await db.prepare(
    `INSERT INTO opportunity_records
      (id, name, organization, url, category, country_en, country_es, type_en, type_es,
       eligibility_en, eligibility_es, requirements_en, requirements_es,
       deadline_en, deadline_es, deadline_iso, coverage_en, coverage_es,
       verified_at, status, meta_json, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name, organization = excluded.organization, url = excluded.url,
       category = excluded.category, country_en = excluded.country_en, country_es = excluded.country_es,
       type_en = excluded.type_en, type_es = excluded.type_es,
       eligibility_en = excluded.eligibility_en, eligibility_es = excluded.eligibility_es,
       requirements_en = excluded.requirements_en, requirements_es = excluded.requirements_es,
       deadline_en = excluded.deadline_en, deadline_es = excluded.deadline_es, deadline_iso = excluded.deadline_iso,
       coverage_en = excluded.coverage_en, coverage_es = excluded.coverage_es,
       verified_at = excluded.verified_at, status = excluded.status, meta_json = excluded.meta_json,
       updated_at = excluded.updated_at`,
  ).run(
    id,
    input.name.trim(),
    input.organization.trim(),
    url,
    category,
    input.countryEn.trim(),
    input.countryEs.trim(),
    input.typeEn.trim() || input.category,
    input.typeEs.trim() || input.category,
    input.eligibilityEn.trim(),
    input.eligibilityEs.trim(),
    input.requirementsEn.trim(),
    input.requirementsEs.trim(),
    input.deadlineEn.trim(),
    input.deadlineEs.trim(),
    input.deadlineIso || null,
    input.coverageEn.trim(),
    input.coverageEs.trim(),
    verifiedAt,
    status,
    JSON.stringify(meta),
    input.adminId,
    existing?.created_at ?? now,
    now,
  );
  return (await listOpportunityRecords()).find((row) => row.id === id) ?? null;
}

export function recordToOpportunityItem(record: OpportunityRecordRow): OpportunityItem {
  return {
    id: record.id,
    name: record.name,
    organization: record.organization,
    country: { en: record.country_en, es: record.country_es },
    type: { en: record.type_en, es: record.type_es },
    eligibility: { en: record.eligibility_en, es: record.eligibility_es },
    requirements: { en: record.requirements_en, es: record.requirements_es },
    deadline: { en: record.deadline_en, es: record.deadline_es },
    coverage: { en: record.coverage_en, es: record.coverage_es },
    url: record.url,
    verified: record.verified_at ? new Date(record.verified_at).toISOString().slice(0, 10) : "Not verified",
  };
}

export function recordToMeta(record: OpportunityRecordRow) {
  try {
    const parsed = JSON.parse(record.meta_json) as Partial<(typeof OPPORTUNITY_META)[string]>;
    return {
      category: (parsed.category ?? record.category) as OpportunityCategory,
      countryCodes: parsed.countryCodes ?? "multiple",
      ageMin: parsed.ageMin ?? null,
      ageMax: parsed.ageMax ?? null,
      levels: Array.isArray(parsed.levels) ? parsed.levels : [],
      interests: Array.isArray(parsed.interests) ? parsed.interests : [],
      coverageType: parsed.coverageType ?? "varies",
      costs: { en: "Confirm what the official programme covers.", es: "Confirma qué cubre el programa oficial." },
      process: {
        en: "Read the official page and follow the organization's application steps.",
        es: "Lee la página oficial y sigue los pasos de solicitud de la organización.",
      },
      language: {
        en: "Check the language requirement on the official page.",
        es: "Revisa el requisito de idioma en la página oficial.",
      },
    };
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------------------
// Community Impact (controlled pilot)
// ---------------------------------------------------------------------------

export type CommunityChallengeRow = {
  id: string;
  title: string;
  organization: string;
  description_en: string;
  description_es: string;
  deliverable_en: string;
  deliverable_es: string;
  skills_json: string;
  paths_json: string;
  difficulty: "foundation" | "beginner" | "intermediate" | "advanced";
  hours_per_week: number;
  location_scope: "remote" | "local";
  status: "draft" | "published" | "archived";
  verified_partner: number;
  created_by: string | null;
  created_at: number;
  updated_at: number;
};

export type CommunityInterestRow = {
  id: number;
  challenge_id: string;
  user_id: string;
  learner_name?: string;
  message: string;
  status: "submitted" | "accepted" | "declined" | "completed";
  org_feedback: string | null;
  verification: "self_reported" | "platform_validated" | "organization_verified";
  created_at: number;
  updated_at: number;
  challenge_title?: string;
  organization?: string;
};

export async function listCommunityChallenges(all = false): Promise<CommunityChallengeRow[]> {
  const rows = await db
    .prepare(
      `SELECT * FROM community_challenges ${all ? "" : "WHERE status = 'published' AND verified_partner = 1"}
       ORDER BY created_at DESC`,
    )
    .all() as unknown as CommunityChallengeRow[];
  return rows.map((row) => ({ ...row }));
}

export async function saveCommunityChallenge(input: {
  id?: string;
  title: string;
  organization: string;
  descriptionEn: string;
  descriptionEs: string;
  deliverableEn: string;
  deliverableEs: string;
  skills: string[];
  pathIds: string[];
  difficulty: CommunityChallengeRow["difficulty"];
  hoursPerWeek: number;
  locationScope: CommunityChallengeRow["location_scope"];
  status: CommunityChallengeRow["status"];
  verifiedPartner: boolean;
  adminId: string;
}): Promise<CommunityChallengeRow | null> {
  if (!input.title.trim() || !input.organization.trim()) return null;
  if (!input.descriptionEn.trim() || !input.descriptionEs.trim()) return null;
  if (input.status === "published" && !input.verifiedPartner) return null;
  const now = Date.now();
  const id = input.id || `community-${crypto.randomUUID()}`;
  const existing = input.id
    ? ((await listCommunityChallenges(true)).find((row) => row.id === input.id) ?? null)
    : null;
  if (input.id && !existing) return null;
  await db.prepare(
    `INSERT INTO community_challenges
      (id, title, organization, description_en, description_es, deliverable_en, deliverable_es,
       skills_json, paths_json, difficulty, hours_per_week, location_scope, status, verified_partner,
       created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       title = excluded.title, organization = excluded.organization,
       description_en = excluded.description_en, description_es = excluded.description_es,
       deliverable_en = excluded.deliverable_en, deliverable_es = excluded.deliverable_es,
       skills_json = excluded.skills_json, paths_json = excluded.paths_json,
       difficulty = excluded.difficulty, hours_per_week = excluded.hours_per_week,
       location_scope = excluded.location_scope, status = excluded.status,
       verified_partner = excluded.verified_partner, updated_at = excluded.updated_at`,
  ).run(
    id,
    input.title.trim(),
    input.organization.trim(),
    input.descriptionEn.trim(),
    input.descriptionEs.trim(),
    input.deliverableEn.trim(),
    input.deliverableEs.trim(),
    JSON.stringify(input.skills.filter(Boolean)),
    JSON.stringify(input.pathIds.filter(Boolean)),
    input.difficulty,
    Math.min(40, Math.max(1, input.hoursPerWeek)),
    input.locationScope === "local" ? "local" : "remote",
    input.status,
    input.verifiedPartner ? 1 : 0,
    input.adminId,
    existing?.created_at ?? now,
    now,
  );
  return (await listCommunityChallenges(true)).find((row) => row.id === id) ?? null;
}

export async function addCommunityInterest(input: {
  challengeId: string;
  userId: string;
  message: string;
}): Promise<{ ok: boolean; existing?: boolean }> {
  const challenge = await db
    .prepare("SELECT id FROM community_challenges WHERE id = ? AND status = 'published' AND verified_partner = 1")
    .get(input.challengeId);
  if (!challenge) return { ok: false };
  const existing = await db
    .prepare("SELECT id FROM community_interests WHERE challenge_id = ? AND user_id = ?")
    .get(input.challengeId, input.userId);
  if (existing) return { ok: false, existing: true };
  const now = Date.now();
  await db.prepare(
    `INSERT INTO community_interests (challenge_id, user_id, message, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(input.challengeId, input.userId, input.message, now, now);
  return { ok: true };
}

export async function listCommunityInterests(userId?: string): Promise<CommunityInterestRow[]> {
  const rows = await db
    .prepare(
      `SELECT i.*, u.name AS learner_name, c.title AS challenge_title, c.organization
       FROM community_interests i
       JOIN users u ON u.id = i.user_id
       JOIN community_challenges c ON c.id = i.challenge_id
       ${userId ? "WHERE i.user_id = ?" : ""}
       ORDER BY i.updated_at DESC LIMIT 100`,
    )
    .all(...(userId ? [userId] : [])) as unknown as CommunityInterestRow[];
  return rows.map((row) => ({
    ...row,
    learner_name: row.learner_name ? shortName(row.learner_name) : undefined,
  }));
}

export async function updateCommunityInterest(input: {
  id: number;
  status: CommunityInterestRow["status"];
  orgFeedback: string;
  verification: CommunityInterestRow["verification"];
}): Promise<CommunityInterestRow | null> {
  const allowedStatus = ["submitted", "accepted", "declined", "completed"];
  const allowedVerification = ["self_reported", "platform_validated", "organization_verified"];
  if (!allowedStatus.includes(input.status) || !allowedVerification.includes(input.verification)) return null;
  const existing = await db.prepare("SELECT id FROM community_interests WHERE id = ?").get(input.id);
  if (!existing) return null;
  // Organization verification needs recorded feedback. Never allow an empty claim.
  if (input.verification === "organization_verified" && !input.orgFeedback.trim()) return null;
  await db.prepare(
    "UPDATE community_interests SET status = ?, org_feedback = ?, verification = ?, updated_at = ? WHERE id = ?",
  ).run(input.status, input.orgFeedback.trim() || null, input.verification, Date.now(), input.id);
  return (await listCommunityInterests()).find((row) => row.id === input.id) ?? null;
}
