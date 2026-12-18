import "server-only";
import { getEnrollments, getProfile, getProgress, type Profile } from "./db";
import { allMilestones, getPath } from "./curriculum";
import {
  listCommunityChallenges,
  listCommunityInterests,
  type CommunityChallengeRow,
  type CommunityInterestRow,
} from "./admin-store";
import type { Localized } from "./i18n";

export interface CommunityMatch {
  challenge: CommunityChallengeRow;
  score: number;
  reasons: { en: string; es: string }[];
  cautions: { en: string; es: string }[];
}

function parseList(value: string): string[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

/**
 * Match verified pilot challenges with the learner's enrolled paths, completed
 * skills and available weekly time. Location is never inferred.
 */
export async function matchCommunityChallenges(
  userId: string,
  options?: { profile?: Profile; challenges?: CommunityChallengeRow[] },
): Promise<CommunityMatch[]> {
  const profile = options?.profile ?? await getProfile(userId);
  const challenges = options?.challenges ?? await listCommunityChallenges(false);
  const enrolled = new Set(await getEnrollments(userId));
  const skills = new Set<string>();
  const progress = await getProgress(userId);
  for (const path of (await getEnrollments(userId)).map(getPath)) {
    if (!path) continue;
    for (const milestone of allMilestones(path)) {
      if (progress.some((row) => row.milestone_id === milestone.id && row.status === "completed")) {
        milestone.skills.forEach((skill) => skills.add(skill));
      }
    }
  }
  const availableHours = Math.max(1, Math.round(((profile.minutes_per_day || 30) * 5) / 60));
  const matches: CommunityMatch[] = [];
  for (const challenge of challenges) {
    if (challenge.status !== "published" || challenge.verified_partner !== 1) continue;
    const wantedPaths = parseList(challenge.paths_json);
    const wantedSkills = parseList(challenge.skills_json);
    const sharedPaths = wantedPaths.filter((item) => enrolled.has(item));
    const sharedSkills = wantedSkills.filter((item) => skills.has(item));
    const reasons: { en: string; es: string }[] = [];
    const cautions: { en: string; es: string }[] = [];
    let score = 0;
    if (sharedPaths.length) {
      score += Math.min(45, sharedPaths.length * 30);
      reasons.push({
        en: "You are enrolled in a related learning path.",
        es: "Estás inscrito en una ruta de aprendizaje relacionada.",
      });
    }
    if (sharedSkills.length) {
      score += Math.min(35, sharedSkills.length * 15);
      reasons.push({
        en: "You completed lessons that practise the skills this challenge uses.",
        es: "Completaste lecciones que practican las habilidades de este reto.",
      });
    }
    if (challenge.hours_per_week <= availableHours) {
      score += 20;
      reasons.push({
        en: `It needs about ${challenge.hours_per_week} hours a week. Your plan has about ${availableHours} hours.`,
        es: `Necesita unas ${challenge.hours_per_week} horas por semana. Tu plan tiene unas ${availableHours} horas.`,
      });
    } else {
      cautions.push({
        en: `It asks for about ${challenge.hours_per_week} hours a week. That is more than the time in your current plan.`,
        es: `Pide unas ${challenge.hours_per_week} horas por semana. Es más tiempo del que hay en tu plan actual.`,
      });
    }
    if (challenge.location_scope === "local") {
      cautions.push({
        en: "This partner works locally. Openlearn has not matched your location because you did not provide one. Ask the partner how to take part.",
        es: "Este socio trabaja en una zona local. Openlearn no comparó tu ubicación porque no la diste. Pregunta al socio cómo participar.",
      });
    }
    cautions.push({
      en: "Interest is not acceptance. The partner decides who takes part.",
      es: "El interés no significa aceptación. El socio decide quién participa.",
    });
    matches.push({ challenge, score: Math.min(100, score), reasons, cautions });
  }
  return matches.sort((a, b) => b.score - a.score || a.challenge.title.localeCompare(b.challenge.title));
}

export async function myCommunityInterests(userId: string): Promise<CommunityInterestRow[]> {
  return await listCommunityInterests(userId);
}

export function loc(value: { en: string; es: string }, lang: "en" | "es"): string {
  return lang === "es" && value.es ? value.es : value.en;
}

export type { Localized };
