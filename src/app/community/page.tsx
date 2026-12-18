import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/db";
import { paths } from "@/content";
import { matchCommunityChallenges, myCommunityInterests } from "@/lib/community";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { CommunityBoard } from "@/components/CommunityBoard";
import type { CommunityMatch } from "@/lib/community";

export const metadata = { title: "Community impact" };

export default async function CommunityPage() {
  if (process.env.COMMUNITY_ENABLED === "false") notFound();
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang = profile.ui_lang;
  const es = lang === "es";
  const matches: CommunityMatch[] = await matchCommunityChallenges(user.id, { profile });
  const interests = await myCommunityInterests(user.id);
  const pathTitles = Object.fromEntries(
    paths.map((path) => [path.id, lang === "es" ? path.title.es ?? path.title.en : path.title.en]),
  );
  const skillLabel = Object.fromEntries(
    paths
      .flatMap((path) => path.skills)
      .map((skill) => [skill.id, lang === "es" ? skill.label.es ?? skill.label.en : skill.label.en]),
  );

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        <PageHeader
          eyebrow={es ? "Impacto comunitario" : "Community impact"}
          title={es ? "Usa lo que aprendes para resolver problemas reales." : "Use what you learn to solve real problems."}
          description={
            es
              ? "Retos opcionales de socios verificados. Cada reto indica habilidades, tiempo y entregable. El interés no es aceptación."
              : "Optional challenges from verified partners. Each challenge lists skills, time and a deliverable. Interest is not acceptance."
          }
        />
        <CommunityBoard
          lang={lang}
          matches={matches.map((match) => ({
            challenge: match.challenge,
            score: match.score,
            reasons: match.reasons,
            cautions: match.cautions,
          }))}
          initialInterests={interests}
          pathTitles={pathTitles}
          skillLabel={skillLabel}
        />
      </div>
    </AppShell>
  );
}
