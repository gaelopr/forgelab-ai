import { NextResponse } from "next/server";
import { databaseIsRemote, db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Public health probe for the hosting platform. No personal data. */
export async function GET() {
  const database = databaseIsRemote() ? "postgresql" : "sqlite";
  try {
    await db.prepare("SELECT 1 AS ok").get();
    return NextResponse.json(
      { status: "ok", database, time: new Date().toISOString() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error(
      `[health] database check failed: ${error instanceof Error ? error.message : String(error)}`,
    );
    return NextResponse.json(
      { status: "error", database, time: new Date().toISOString() },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
