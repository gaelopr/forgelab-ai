import Link from "next/link";
import { Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getEnrollments, getProfile, getProgress } from "@/lib/db";
import { paths, plannedPaths } from "@/content";
import { allMilestones, pathProgress } from "@/lib/curriculum";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { LearningLibrary, type LibraryPath, type PlannedItem } from "@/components/learning/LearningLibrary";
import { pick, type Lang } from "@/lib/i18n";

export const metadata = { title: "Explore learning" };

const DOMAIN_LABELS: Record<string, { en: string; es: string }> = {
  programming: { en: "Programming", es: "Programación" },
  web: { en: "Digital skills", es: "Habilidades digitales" },
  ai: { en: "Artificial intelligence", es: "Inteligencia artificial" },
  math: { en: "Mathematics", es: "Matemáticas" },
  data: { en: "Data", es: "Datos" },
  english: { en: "English", es: "Inglés" },
  finance: { en: "Financial literacy", es: "Educación financiera" },
  business: { en: "Business", es: "Negocios" },
  electronics: { en: "Electronics", es: "Electrónica" },
  science: { en: "Science", es: "Ciencia" },
};

export default async function PathsPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const progress = await getProgress(user.id);
  const enrolled = await getEnrollments(user.id);

  const items: LibraryPath[] = paths.map((path) => {
    const stats = pathProgress(path, progress);
    const milestones = allMilestones(path);
    const levelLabel = pick(path.level, lang);
    const levelLower = levelLabel.toLowerCase();
    return {
      id: path.id,
      title: pick(path.title, lang),
      domain: path.domain,
      domainLabel: pick(DOMAIN_LABELS[path.domain] ?? { en: path.domain, es: path.domain }, lang),
      tagline: pick(path.tagline, lang),
      level: levelLabel,
      hours: path.hours,
      skills: path.skills.map((skill) => pick(skill.label, lang)),
      project: pick(path.stages[0].project.title, lang),
      offline: milestones.length > 0 && milestones.every((milestone) => milestone.offline),
      short: milestones.some((milestone) => milestone.minutes <= 30),
      beginner: levelLower.includes("beginner") || levelLower.includes("principiante") || levelLower.includes("básic"),
      enrolled: enrolled.includes(path.id),
      percent: stats.percent,
      nextTitle: stats.next ? pick(stats.next.title, lang) : null,
      nextMinutes: stats.next?.minutes ?? null,
    };
  });

  const planned: PlannedItem[] = plannedPaths.map((item) => ({
    domain: item.domain,
    domainLabel: pick(DOMAIN_LABELS[item.domain] ?? { en: item.domain, es: item.domain }, lang),
    title: pick(item.title, lang),
    tagline: pick(item.tagline, lang),
  }));

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <PageHeader
        eyebrow={es ? "Biblioteca de aprendizaje" : "Learning library"}
        title={es ? "Explora lo que puedes aprender." : "Explore what you can learn."}
        description={
          es
            ? "Empieza por lo que te interesa. No necesitas experiencia previa."
            : "Start with what interests you. You don't need previous experience."
        }
        action={
          <Link className="btn btn-quiet" href="/blueprint">
            <Sparkles size={16} aria-hidden="true" /> {es ? "Crear mi plan" : "Build my blueprint"}
          </Link>
        }
      />
      <LearningLibrary lang={lang} items={items} planned={planned} />
    </AppShell>
  );
}
