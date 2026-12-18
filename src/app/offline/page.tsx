import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/db";
import { paths } from "@/content";
import { listConflicts } from "@/lib/learning-store";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { OfflineManager } from "@/components/OfflineManager";
import { pick, t, type Lang } from "@/lib/i18n";

export const metadata = { title: "Offline learning" };

export default async function OfflinePage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;

  const estimates: Record<string, number> = {};
  for (const path of paths) {
    estimates[path.id] = new Blob([
      JSON.stringify({ path, version: 1, generatedAt: new Date().toISOString() }),
    ]).size;
  }

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <PageHeader
        eyebrow={lang === "es" ? "Sin conexión" : "Offline learning"}
        title={t(lang, "offline.title")}
        description={t(lang, "offline.sub")}
      />
      <div style={{ maxWidth: "56rem" }}>
        <OfflineManager
          lang={lang}
          paths={paths.map((path) => ({ id: path.id, title: pick(path.title, lang) }))}
          estimates={estimates}
          initialConflicts={(await listConflicts(user.id, 20)).map((row) => ({
            id: row.id,
            milestone_id: row.milestone_id,
            created_at: row.created_at,
          }))}
        />
      </div>
    </AppShell>
  );
}
