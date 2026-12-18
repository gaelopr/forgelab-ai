import { NextResponse } from "next/server";
import { apiUser, bad, bool, forbidden, num, readJson, str } from "@/lib/api";
import {
  saveCommunityChallenge,
  updateCommunityInterest,
  type CommunityChallengeRow,
  type CommunityInterestRow,
} from "@/lib/admin-store";

function parseList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => (typeof item === "string" ? item.trim() : "")).filter(Boolean).slice(0, 12);
  }
  if (typeof value === "string") {
    return value.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 12);
  }
  return [];
}

const DIFFICULTIES: CommunityChallengeRow["difficulty"][] = ["foundation", "beginner", "intermediate", "advanced"];
const STATUSES: CommunityChallengeRow["status"][] = ["draft", "published", "archived"];
const INTEREST_STATUSES: CommunityInterestRow["status"][] = ["submitted", "accepted", "declined", "completed"];
const VERIFICATIONS: CommunityInterestRow["verification"][] = [
  "self_reported",
  "platform_validated",
  "organization_verified",
];

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  if (user.role !== "admin") return forbidden();
  const body = await readJson(request);
  const action = str(body.action, 30);

  if (action === "save_challenge") {
    const difficultyRaw = str(body.difficulty, 20);
    const statusRaw = str(body.status, 20);
    if (!DIFFICULTIES.includes(difficultyRaw as CommunityChallengeRow["difficulty"])) {
      return bad("Choose a valid difficulty.");
    }
    if (!STATUSES.includes(statusRaw as CommunityChallengeRow["status"])) {
      return bad("Choose a valid status.");
    }
    const verifiedPartner = bool(body.verifiedPartner);
    if (statusRaw === "published" && !verifiedPartner) {
      return bad("A challenge can be published only after a partner is verified.");
    }
    const challenge = await saveCommunityChallenge({
      id: str(body.id, 100) || undefined,
      title: str(body.title, 160).trim(),
      organization: str(body.organization, 160).trim(),
      descriptionEn: str(body.descriptionEn, 2000).trim(),
      descriptionEs: str(body.descriptionEs, 2000).trim(),
      deliverableEn: str(body.deliverableEn, 500).trim(),
      deliverableEs: str(body.deliverableEs, 500).trim(),
      skills: parseList(body.skills),
      pathIds: parseList(body.pathIds),
      difficulty: difficultyRaw as CommunityChallengeRow["difficulty"],
      hoursPerWeek: Math.trunc(num(body.hoursPerWeek, 2)),
      locationScope: str(body.locationScope, 20) === "local" ? "local" : "remote",
      status: statusRaw as CommunityChallengeRow["status"],
      verifiedPartner,
      adminId: user.id,
    });
    if (!challenge) return bad("Complete the title, organization and both description languages.");
    return NextResponse.json({ ok: true, challenge });
  }

  if (action === "update_interest") {
    const id = Math.trunc(num(body.id, 0));
    const statusRaw = str(body.status, 20);
    const verificationRaw = str(body.verification, 30);
    const orgFeedback = str(body.orgFeedback, 1200).trim();
    if (!id) return bad("Choose a contribution.");
    if (!INTEREST_STATUSES.includes(statusRaw as CommunityInterestRow["status"])) {
      return bad("Choose a valid status.");
    }
    if (!VERIFICATIONS.includes(verificationRaw as CommunityInterestRow["verification"])) {
      return bad("Choose a valid verification level.");
    }
    if (verificationRaw === "organization_verified" && orgFeedback.length < 5) {
      return bad("Record partner feedback before you mark a contribution organization-verified.");
    }
    const interest = await updateCommunityInterest({
      id,
      status: statusRaw as CommunityInterestRow["status"],
      orgFeedback,
      verification: verificationRaw as CommunityInterestRow["verification"],
    });
    if (!interest) return bad("Contribution not found or feedback is missing.", 404);
    return NextResponse.json({ ok: true, interest });
  }

  return bad("Unknown action.");
}
