import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/db";
import { listUserCircles } from "@/lib/learning-store";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { CirclesHome } from "@/components/CirclesHome";
import type { Lang } from "@/lib/i18n";

export const metadata = { title: "Learning circles" };

export default async function CirclesPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const circles = await listUserCircles(user.id);

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        <PageHeader
          eyebrow={es ? "Círculos de aprendizaje" : "Learning circles"}
          title={es ? "Aprende con un grupo pequeño y privado." : "Learn with a small private group."}
          description={
            es
              ? "Comparte metas, proyectos y comentarios con hasta 8 personas. Es opcional y no es una red social abierta."
              : "Share goals, projects and feedback with up to 8 people. It is optional and not an open social network."
          }
        />
        <CirclesHome
          lang={lang}
          userId={user.id}
          circles={circles.map((circle) => ({
            id: circle.id,
            name: circle.name,
            topic: circle.topic,
            invite_code: circle.invite_code,
            created_by: circle.created_by,
            member_count: circle.member_count ?? 0,
          }))}
        />
      </div>
    </AppShell>
  );
}
