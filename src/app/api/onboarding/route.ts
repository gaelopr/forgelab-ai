import { NextResponse } from "next/server";
import { apiUser, bad, bool, num, readJson, str } from "@/lib/api";
import { enroll, logActivity, updateProfile } from "@/lib/db";
import { recommendPath } from "@/lib/curriculum";

const GOALS = [
  "job",
  "career",
  "english",
  "finance",
  "business",
  "math",
  "science",
  "programming",
  "digital",
  "ai",
  "data",
  "web",
  "portfolio",
  "school",
  "health",
  "art",
  "agriculture",
  "trade",
];
const EXPERIENCE = ["none", "some", "confident"];
const DEVICES = ["android", "iphone", "laptop", "shared", "tablet"];
const CONNECTIVITY = ["offline", "limited", "reliable"];

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  const body = await readJson(request);

  const goal = GOALS.includes(str(body.goal)) ? str(body.goal) : null;
  const experience = EXPERIENCE.includes(str(body.experience)) ? str(body.experience) : null;
  const device = DEVICES.includes(str(body.device)) ? str(body.device) : null;
  const connectivity = CONNECTIVITY.includes(str(body.connectivity)) ? str(body.connectivity) : null;
  const minutes = Math.min(240, Math.max(10, num(body.minutesPerDay, 30)));
  const contentLang = str(body.contentLang) === "es" ? "es" : "en";
  const uiLang = str(body.uiLang) === "es" ? "es" : "en";
  const aiLang = str(body.aiLang) === "es" ? "es" : "en";

  await updateProfile(user.id, {
    goal,
    experience,
    device,
    connectivity,
    minutes_per_day: minutes,
    content_lang: contentLang,
    ui_lang: uiLang,
    ai_lang: aiLang,
    low_bandwidth: bool(body.lowBandwidth) || connectivity === "limited" || connectivity === "offline" ? 1 : 0,
    onboarded: 1,
  });

  const pathId = recommendPath({ goal, experience });
  await enroll(user.id, pathId);
  await logActivity(user.id, "path_enrolled", pathId, pathId);
  // Offer the optional diagnostic before the path. It can be skipped.
  return NextResponse.json({ ok: true, pathId, redirect: `/diagnostic/${pathId}?onboarding=1` });
}
