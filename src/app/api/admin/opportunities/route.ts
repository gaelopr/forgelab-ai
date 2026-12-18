import { NextResponse } from "next/server";
import { apiUser, bad, bool, forbidden, num, readJson, str } from "@/lib/api";
import {
  OPPORTUNITY_STATUSES,
  listOpportunityRecords,
  saveOpportunityOverride,
  saveOpportunityRecord,
  type OpportunityAdminStatus,
} from "@/lib/admin-store";
import type { OpportunityCategory, OpportunityLevel } from "@/content/opportunities";

const CATEGORIES: OpportunityCategory[] = [
  "scholarship",
  "certification",
  "internship",
  "apprenticeship",
  "competition",
  "research",
  "mentorship",
  "university_course",
  "entrepreneurship",
];
const LEVELS: OpportunityLevel[] = ["secondary", "undergraduate", "master", "phd", "research", "any"];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function validStatus(value: string): OpportunityAdminStatus | null {
  return OPPORTUNITY_STATUSES.includes(value as OpportunityAdminStatus)
    ? (value as OpportunityAdminStatus)
    : null;
}

function parseList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === "string" ? item.trim() : ""))
      .filter(Boolean)
      .slice(0, 12);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 12);
  }
  return [];
}

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  if (user.role !== "admin") return forbidden();
  const body = await readJson(request);
  const action = str(body.action, 30);

  if (action === "override") {
    const opportunityId = str(body.opportunityId, 100);
    const status = validStatus(str(body.status, 20));
    if (!opportunityId || !status) return bad("Choose a record and a valid status.");
    const deadlineIso = str(body.deadlineIso, 10).trim();
    if (deadlineIso && !ISO_DATE.test(deadlineIso)) return bad("Use YYYY-MM-DD for the deadline date.");
    if ((str(body.deadlineEn, 300).trim() || str(body.deadlineEs, 300).trim()) && !deadlineIso) {
      return bad("Add a deadline date when you change the deadline text.");
    }
    const row = await saveOpportunityOverride({
      opportunityId,
      status,
      deadlineEn: str(body.deadlineEn, 300).trim(),
      deadlineEs: str(body.deadlineEs, 300).trim(),
      deadlineIso,
      notes: str(body.notes, 1000).trim(),
      verifyNow: bool(body.verifyNow),
      adminId: user.id,
    });
    if (!row) return bad("Record not found.", 404);
    return NextResponse.json({ ok: true, override: row });
  }

  if (action === "save_record") {
    const status = validStatus(str(body.status, 20));
    if (!status) return bad("Choose a valid status.");
    const category = str(body.category, 40) as OpportunityCategory;
    if (!CATEGORIES.includes(category)) return bad("Choose a valid category.");
    const deadlineIso = str(body.deadlineIso, 10).trim();
    if (deadlineIso && !ISO_DATE.test(deadlineIso)) return bad("Use YYYY-MM-DD for the deadline date.");
    const url = str(body.url, 500).trim();
    if (!/^https:\/\/[^\s]+$/i.test(url)) return bad("Add the official https:// source URL.");
    const ageMinRaw = body.ageMin;
    const ageMaxRaw = body.ageMax;
    const ageMin = ageMinRaw === "" || ageMinRaw === null || ageMinRaw === undefined ? null : Math.trunc(num(ageMinRaw, -1));
    const ageMax = ageMaxRaw === "" || ageMaxRaw === null || ageMaxRaw === undefined ? null : Math.trunc(num(ageMaxRaw, -1));
    if ((ageMin !== null && ageMin < 0) || (ageMax !== null && ageMax < 0)) return bad("Age limits must be positive.");
    if (ageMin !== null && ageMax !== null && ageMin > ageMax) return bad("Minimum age is larger than maximum age.");
    const levels = parseList(body.levels).filter((item): item is OpportunityLevel =>
      LEVELS.includes(item as OpportunityLevel),
    );
    const record = await saveOpportunityRecord({
      id: str(body.id, 100) || undefined,
      name: str(body.name, 160).trim(),
      organization: str(body.organization, 160).trim(),
      url,
      category,
      countryEn: str(body.countryEn, 120).trim(),
      countryEs: str(body.countryEs, 120).trim(),
      typeEn: str(body.typeEn, 80).trim(),
      typeEs: str(body.typeEs, 80).trim(),
      eligibilityEn: str(body.eligibilityEn, 1000).trim(),
      eligibilityEs: str(body.eligibilityEs, 1000).trim(),
      requirementsEn: str(body.requirementsEn, 1000).trim(),
      requirementsEs: str(body.requirementsEs, 1000).trim(),
      deadlineEn: str(body.deadlineEn, 500).trim(),
      deadlineEs: str(body.deadlineEs, 500).trim(),
      deadlineIso,
      coverageEn: str(body.coverageEn, 1000).trim(),
      coverageEs: str(body.coverageEs, 1000).trim(),
      categoryMeta: {
        ageMin,
        ageMax,
        levels,
        interests: parseList(body.interests),
        coverageType: ["full", "partial", "varies"].includes(str(body.coverageType, 20))
          ? (str(body.coverageType, 20) as "full" | "partial" | "varies")
          : "varies",
      },
      status,
      verifyNow: bool(body.verifyNow),
      adminId: user.id,
    });
    if (!record) return bad("Complete the required fields. Published records need a verified source.", 400);
    return NextResponse.json({ ok: true, record });
  }

  if (action === "archive_record" || action === "set_record_status") {
    const id = str(body.id, 100);
    const records = await listOpportunityRecords();
    const existing = records.find((row) => row.id === id);
    if (!existing) return bad("Record not found.", 404);
    const nextStatus =
      action === "archive_record" ? "archived" : validStatus(str(body.status, 20));
    if (!nextStatus) return bad("Choose a valid status.");
    const record = await saveOpportunityRecord({
      id: existing.id,
      name: existing.name,
      organization: existing.organization,
      url: existing.url,
      category: existing.category,
      countryEn: existing.country_en,
      countryEs: existing.country_es,
      typeEn: existing.type_en,
      typeEs: existing.type_es,
      eligibilityEn: existing.eligibility_en,
      eligibilityEs: existing.eligibility_es,
      requirementsEn: existing.requirements_en,
      requirementsEs: existing.requirements_es,
      deadlineEn: existing.deadline_en,
      deadlineEs: existing.deadline_es,
      deadlineIso: existing.deadline_iso ?? "",
      coverageEn: existing.coverage_en,
      coverageEs: existing.coverage_es,
      status: nextStatus,
      verifyNow: bool(body.verifyNow),
      adminId: user.id,
    });
    if (!record) return bad("Could not update this record.");
    return NextResponse.json({ ok: true, record });
  }

  return bad("Unknown action.");
}
