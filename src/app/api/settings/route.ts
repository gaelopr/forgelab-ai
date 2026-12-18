import { NextResponse } from "next/server";
import { apiUser, bad, bool, num, readJson, str } from "@/lib/api";
import { updateProfile } from "@/lib/db";
import type { Profile } from "@/lib/db";

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  const body = await readJson(request);
  const patch: Partial<Profile> = {};

  if ("ui_lang" in body) patch.ui_lang = str(body.ui_lang) === "es" ? "es" : "en";
  if ("content_lang" in body) patch.content_lang = str(body.content_lang) === "es" ? "es" : "en";
  if ("ai_lang" in body) patch.ai_lang = str(body.ai_lang) === "es" ? "es" : "en";
  if ("font_scale" in body) {
    const value = str(body.font_scale);
    patch.font_scale = value === "sm" || value === "lg" ? value : "md";
  }
  if ("minutes_per_day" in body) {
    patch.minutes_per_day = Math.min(240, Math.max(10, num(body.minutes_per_day, 30)));
  }
  if ("low_bandwidth" in body) patch.low_bandwidth = bool(body.low_bandwidth) ? 1 : 0;
  if ("dyslexia" in body) patch.dyslexia = bool(body.dyslexia) ? 1 : 0;
  if ("high_contrast" in body) patch.high_contrast = bool(body.high_contrast) ? 1 : 0;
  if ("reduce_motion" in body) patch.reduce_motion = bool(body.reduce_motion) ? 1 : 0;
  if ("reading_width" in body) {
    const value = str(body.reading_width);
    patch.reading_width = value === "compact" || value === "wide" ? value : "comfortable";
  }
  if ("reading_mode" in body) patch.reading_mode = str(body.reading_mode) === "calm" ? "calm" : "full";
  if ("explanation_style" in body) {
    const value = str(body.explanation_style);
    const styles = ["simple", "detailed", "visual", "analogy", "step", "example"];
    patch.explanation_style = (styles.includes(value) ? value : "simple") as Profile["explanation_style"];
  }

  await updateProfile(user.id, patch);
  return NextResponse.json({ ok: true });
}
