import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/db";
import { AppShell } from "@/components/AppShell";
import { OfflineReader } from "@/components/OfflineReader";
import type { Lang } from "@/lib/i18n";

export const metadata = { title: "Read offline" };

export default async function OfflineReaderPage({ params }: { params: Promise<{ pathId: string }> }) {
  const { pathId } = await params;
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <OfflineReader pathId={pathId} lang={lang} />
    </AppShell>
  );
}
