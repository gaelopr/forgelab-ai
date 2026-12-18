import { NextResponse } from "next/server";
import { apiUser, bad } from "@/lib/api";
import { getPath } from "@/lib/curriculum";

/** Full path payload for offline download. Requires a session. */
export async function GET(_request: Request, { params }: { params: Promise<{ pathId: string }> }) {
  const user = await apiUser();
  if (!user) return bad("Sign in to download content.", 401);
  const { pathId } = await params;
  const path = getPath(pathId);
  if (!path) return bad("Unknown path.", 404);
  return NextResponse.json(
    { path, version: 1, generatedAt: new Date().toISOString() },
    { headers: { "Cache-Control": "private, max-age=3600" } },
  );
}
