import { OPPORTUNITIES, OPPORTUNITY_META, type OpportunityCategory, type OpportunityItem, type OpportunityMeta } from "@/content/opportunities";
import { getEnrollments, getProfile, type Profile } from "@/lib/db";
import { getPath } from "@/lib/curriculum";
import { listSavedOpportunities } from "@/lib/learning-store";
import {
  listOpportunityOverrides,
  listOpportunityRecords,
  recordToMeta,
  recordToOpportunityItem,
} from "@/lib/admin-store";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Active records: verified, not archived, and not past a known ISO deadline. */
export async function activeOpportunities(): Promise<{ item: OpportunityItem; meta?: OpportunityMeta }[]> {
  const today = todayIso();
  const overrides = new Map((await listOpportunityOverrides()).map((row) => [row.opportunity_id, row]));
  const output: { item: OpportunityItem; meta?: OpportunityMeta }[] = [];
  for (const item of OPPORTUNITIES) {
    const override = overrides.get(item.id);
    if (override && override.status !== "verified") continue;
    if (override?.deadline_iso && override.deadline_iso < today) continue;
    const effective: OpportunityItem = override
      ? {
          ...item,
          deadline: {
            en: override.deadline_override_en || item.deadline.en,
            es: override.deadline_override_es || item.deadline.es,
          },
          verified: override.last_verified_at
            ? new Date(override.last_verified_at).toISOString().slice(0, 10)
            : item.verified,
        }
      : item;
    output.push({ item: effective, meta: OPPORTUNITY_META[item.id] });
  }
  for (const record of await listOpportunityRecords()) {
    if (record.status !== "verified" || !record.verified_at) continue;
    if (record.deadline_iso && record.deadline_iso < today) continue;
    output.push({ item: recordToOpportunityItem(record), meta: recordToMeta(record) });
  }
  return output;
}

export interface OpportunityMatch {
  item: OpportunityItem;
  saved: boolean;
  score: number;
  reasons: { en: string; es: string }[];
  cautions: { en: string; es: string }[];
  category: OpportunityCategory;
  levels: string[];
  countryKey: string;
}

export interface OpportunityFilters {
  category?: string;
  level?: string;
  country?: string;
  savedOnly?: boolean;
}

const GOAL_INTERESTS: Record<string, string[]> = {
  english: ["study", "language", "work"],
  finance: ["business", "entrepreneurship", "study"],
  business: ["business", "entrepreneurship", "leadership"],
  math: ["science", "engineering", "study"],
  science: ["science", "research", "study"],
  programming: ["science", "engineering", "technology", "study"],
  digital: ["technology", "study"],
  ai: ["science", "research", "technology"],
  data: ["science", "research", "technology"],
  web: ["technology", "study"],
  job: ["work", "study", "leadership"],
  career: ["work", "leadership", "study"],
  school: ["study"],
  health: ["science", "research"],
  agriculture: ["science", "research"],
  trade: ["work", "study"],
  art: ["study"],
};

const DOMAIN_INTERESTS: Record<string, string[]> = {
  english: ["language", "work", "study"],
  finance: ["business", "entrepreneurship", "study"],
  business: ["business", "entrepreneurship", "leadership"],
  math: ["science", "engineering", "study"],
  science: ["science", "research"],
  programming: ["technology", "engineering", "science"],
  web: ["technology"],
  ai: ["science", "research", "technology"],
  data: ["science", "research", "technology"],
};

/**
 * OpportunityMatcher. It only uses information the learner gave us or facts
 * from the verified record. It never claims a learner is eligible, and it
 * never infers a country, age or education level.
 */
export async function matchOpportunities(
  userId: string,
  options?: { profile?: Profile },
): Promise<OpportunityMatch[]> {
  const profile = options?.profile ?? await getProfile(userId);
  const savedSet = new Set(await listSavedOpportunities(userId));
  const enrolled = (await getEnrollments(userId))
    .map(getPath)
    .filter((path): path is NonNullable<typeof path> => Boolean(path));
  const interestSet = new Set<string>(GOAL_INTERESTS[profile.goal ?? ""] ?? []);
  const domainSet = new Set<string>();
  for (const path of enrolled) {
    domainSet.add(path.domain);
    for (const interest of DOMAIN_INTERESTS[path.domain] ?? []) interestSet.add(interest);
  }

  const matches: OpportunityMatch[] = (await activeOpportunities()).map(({ item, meta }) => {
    const reasons: { en: string; es: string }[] = [];
    const cautions: { en: string; es: string }[] = [];
    let score = 0;

    if (meta) {
      const shared = meta.interests.filter((interest) => interestSet.has(interest));
      if (shared.length) {
        score += Math.min(40, shared.length * 15);
        reasons.push({
          en: `Your goal or current paths connect with: ${shared.join(", ")}.`,
          es: `Tu meta o rutas actuales se relacionan con: ${shared.join(", ")}.`,
        });
      }
    } else {
      reasons.push({
        en: "This record has no interest tags yet, so we cannot score the match.",
        es: "Este registro aún no tiene etiquetas de interés, así que no podemos calcular la afinidad.",
      });
    }

    if (!meta || meta.ageMin === null || meta.ageMax === null) {
      cautions.push({
        en: "Age eligibility is not stated clearly in the verified record. Check the official page.",
        es: "La elegibilidad por edad no aparece clara en el registro verificado. Revisa la página oficial.",
      });
    }
    if (meta?.countryCodes === "multiple") {
      cautions.push({
        en: "Eligible countries depend on the official programme or partner list.",
        es: "Los países elegibles dependen del programa o de la lista oficial de socios.",
      });
    }
    if (meta?.coverageType === "varies") {
      cautions.push({
        en: "Financial coverage varies. Confirm what is included for your chosen programme.",
        es: "La cobertura económica varía. Confirma qué incluye el programa que elijas.",
      });
    }
    cautions.push({
      en: "Openlearn does not decide eligibility or guarantee admission. Confirm country, age, education and language rules with the official organization.",
      es: "Openlearn no decide tu elegibilidad ni garantiza admisión. Confirma país, edad, estudios e idioma con la organización oficial.",
    });

    return {
      item,
      saved: savedSet.has(item.id),
      score: Math.min(100, score),
      reasons: reasons.slice(0, 2),
      cautions,
      category: meta?.category ?? "scholarship",
      levels: meta?.levels ?? [],
      countryKey: item.country.en,
    };
  }).sort((a, b) => Number(b.saved) - Number(a.saved) || b.score - a.score || a.item.name.localeCompare(b.item.name));

  return matches;
}

export function filterOpportunities(matches: OpportunityMatch[], filters: OpportunityFilters): OpportunityMatch[] {
  return matches.filter((match) => {
    if (filters.category && filters.category !== "all" && match.category !== filters.category) return false;
    if (filters.level && filters.level !== "all" && !match.levels.includes(filters.level)) return false;
    if (filters.country && filters.country !== "all" && match.item.country.en !== filters.country) return false;
    if (filters.savedOnly && !match.saved) return false;
    return true;
  });
}

export async function opportunityById(id: string): Promise<OpportunityItem | undefined> {
  return (await activeOpportunities()).find((entry) => entry.item.id === id)?.item;
}

export async function opportunityMeta(id: string) {
  return (await activeOpportunities()).find((entry) => entry.item.id === id)?.meta;
}

export const OPPORTUNITY_COUNTRIES = [...new Set(OPPORTUNITIES.map((item) => item.country.en))];
