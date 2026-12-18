import "server-only";
import { NextResponse } from "next/server";
import { getCurrentUser } from "./auth";
import type { User } from "./db";

export async function apiUser(): Promise<User | null> {
  return await getCurrentUser();
}

export function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function forbidden() {
  return NextResponse.json({ error: "You do not have permission for this action." }, { status: 403 });
}

export function str(value: unknown, max = 4000): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

export function num(value: unknown, fallback = 0): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function bool(value: unknown): boolean {
  return value === true || value === "true" || value === 1 || value === "1";
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const data = await request.json();
    return typeof data === "object" && data !== null ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}
