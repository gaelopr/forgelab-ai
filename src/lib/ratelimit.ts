import "server-only";
import { db } from "./db";

/**
 * Shared rate limiter stored in the application database (SQLite or
 * PostgreSQL), so every app instance sees the same counters. The upsert is a
 * single statement and is atomic on both engines.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  if (limit <= 0) return false;
  const now = Date.now();
  const resetAt = now + windowMs;
  const row = (await db
    .prepare(
      `INSERT INTO rate_limits (key, count, reset_at)
       VALUES (?, 1, ?)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN rate_limits.reset_at <= ? THEN 1 ELSE rate_limits.count + 1 END,
         reset_at = CASE WHEN rate_limits.reset_at <= ? THEN ? ELSE rate_limits.reset_at END
       RETURNING count, reset_at`,
    )
    .get(key, resetAt, now, now, resetAt)) as { count: number | string } | undefined;
  return Number(row?.count ?? 0) <= limit;
}

export function clientKey(request: Request, scope: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  return `${scope}:${ip}`;
}
