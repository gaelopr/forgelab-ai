import { NextResponse } from "next/server";
import { apiUser, bad, readJson, str } from "@/lib/api";
import { getProfile, logActivity } from "@/lib/db";
import { addCommunityInterest, listCommunityChallenges } from "@/lib/admin-store";
import { matchCommunityChallenges, myCommunityInterests } from "@/lib/community";
import { clientKey, rateLimit } from "@/lib/ratelimit";

function enabled(): boolean {
  return process.env.COMMUNITY_ENABLED !== "false";
}

export async function GET() {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  if (!enabled()) return NextResponse.json({ challenges: [], interests: [], enabled: false });
  const profile = await getProfile(user.id);
  const challenges = await matchCommunityChallenges(user.id, { profile });
  return NextResponse.json({
    enabled: true,
    challenges: challenges.map((match) => ({
      id: match.challenge.id,
      title: match.challenge.title,
      organization: match.challenge.organization,
      score: match.score,
      reasons: match.reasons,
      cautions: match.cautions,
    })),
    interests: await myCommunityInterests(user.id),
  });
}

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  if (!enabled()) return bad("Community Impact is not available.", 404);
  if (!(await rateLimit(clientKey(request, `community:${user.id}`), 15, 60 * 60 * 1000))) {
    return bad("Too many requests. Try again later.", 429);
  }
  const body = await readJson(request);
  const challengeId = str(body.challengeId, 100);
  const message = str(body.message, 600).trim();
  if (!challengeId) return bad("Choose a challenge.");
  if (message.length < 10) return bad("Write a short message about what you can help with and when.");
  if ((await listCommunityChallenges(false)).every((challenge) => challenge.id !== challengeId)) {
    return bad("This challenge is not open.", 404);
  }
  const result = await addCommunityInterest({ challengeId, userId: user.id, message });
  if (!result.ok) {
    return bad(
      result.existing ? "You already sent interest in this challenge." : "This challenge is not open.",
      result.existing ? 409 : 404,
    );
  }
  await logActivity(user.id, "community_interest", challengeId);
  return NextResponse.json({ ok: true });
}
