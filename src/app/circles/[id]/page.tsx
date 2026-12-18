import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/db";
import { getCircle, isCircleMember, listCircleGoals, listCircleMembers, listCirclePosts } from "@/lib/learning-store";
import { AppShell } from "@/components/AppShell";
import { CircleRoom } from "@/components/CircleRoom";
import type { Lang } from "@/lib/i18n";

export const metadata = { title: "Learning circle" };

function displayName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Learner";
  const last = parts.length > 1 ? ` ${parts[parts.length - 1][0].toUpperCase()}.` : "";
  return `${parts[0]}${last}`;
}

export default async function CirclePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const circle = await getCircle(id);
  if (!circle) notFound();

  if (!await isCircleMember(user.id, id)) {
    return (
      <AppShell user={user} profile={profile} lang={lang}>
        <div className="stack" style={{ maxWidth: "42rem" }}>
          <p className="eyebrow">{es ? "Círculo privado" : "Private circle"}</p>
          <h1 style={{ fontSize: "2rem" }}>{es ? "Este círculo es solo para sus miembros." : "This circle is for its members only."}</h1>
          <p className="small muted">
            {es
              ? "Pide el código de invitación a la persona que lo organiza. No mostramos los mensajes de círculos a los que no perteneces."
              : "Ask the organizer for the invite code. We do not show posts from circles you do not belong to."}
          </p>
          <div>
            <Link className="btn btn-primary" href="/circles">{es ? "Volver a círculos" : "Back to circles"}</Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const members = (await listCircleMembers(id)).map((member) => ({
    name: displayName(member.name),
    role: member.role,
    joined_at: member.joined_at,
  }));
  const posts = await listCirclePosts(id);
  const goals = await listCircleGoals(id);

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        <Link href="/circles" className="small" style={{ color: "var(--forest)", fontWeight: 600 }}>
          ← {es ? "Todos mis círculos" : "All my circles"}
        </Link>
        <CircleRoom
          key={`${circle.id}-${posts.length}-${goals.map((goal) => goal.updated_at).join("-")}`}
          circle={{
            id: circle.id,
            name: circle.name,
            topic: circle.topic,
            invite_code: circle.invite_code,
            created_by: circle.created_by,
            member_count: circle.member_count ?? members.length,
          }}
          members={members}
          initialPosts={posts}
          initialGoals={goals}
          currentUserId={user.id}
          lang={lang}
        />
      </div>
    </AppShell>
  );
}
