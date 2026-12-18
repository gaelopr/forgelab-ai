import { NextResponse } from "next/server";
import { apiUser, bad, forbidden, readJson, str } from "@/lib/api";
import { deleteUser, findUserById, setUserRole, type Role } from "@/lib/db";

const ROLES: Role[] = ["student", "educator", "admin"];

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to continue.", 401);
  if (user.role !== "admin") return forbidden();

  const body = await readJson(request);
  const userId = str(body.userId, 80);
  const action = str(body.action);
  const target = await findUserById(userId);
  if (!target) return bad("Unknown user.", 404);
  if (target.id === user.id) return bad("You cannot change your own account here.", 409);

  if (action === "role") {
    const role = str(body.role) as Role;
    if (!ROLES.includes(role)) return bad("Unknown role.");
    await setUserRole(userId, role);
    return NextResponse.json({ ok: true });
  }
  if (action === "delete") {
    await deleteUser(userId);
    return NextResponse.json({ ok: true });
  }
  return bad("Unknown action.");
}
