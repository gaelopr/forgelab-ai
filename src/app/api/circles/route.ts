import { NextResponse } from "next/server";
import { apiUser, bad, num, readJson, str } from "@/lib/api";
import { db, getProfile, logActivity } from "@/lib/db";
import {
  addCirclePost,
  createCircle,
  getCircle,
  isCircleMember,
  joinCircleByCode,
  leaveCircle,
  listUserCircles,
  reportCirclePost,
  upsertCircleGoal,
} from "@/lib/learning-store";
import { clientKey, rateLimit } from "@/lib/ratelimit";

function containsContactInfo(text: string): boolean {
  return /[\w.+-]+@[\w-]+\.[\w.]+|https?:\/\/|www\.|\+?\d[\d\s-]{7,}\d/.test(text);
}

export async function POST(request: Request) {
  const user = await apiUser();
  if (!user) return bad("Sign in to use Learning Circles.", 401);
  const profile = await getProfile(user.id);
  const es = profile.ui_lang === "es";
  const body = await readJson(request);
  const action = str(body.action, 40);

  if (action === "create") {
    if (!(await rateLimit(clientKey(request, `circle-create:${user.id}`), 6, 60 * 60 * 1000))) {
      return bad(es ? "Demasiados círculos nuevos. Intenta más tarde." : "Too many new circles. Try again later.", 429);
    }
    const owned = (await listUserCircles(user.id)).filter((circle) => circle.created_by === user.id);
    if (owned.length >= 5) return bad(es ? "Puedes crear hasta 5 círculos." : "You can create up to 5 circles.");
    const name = str(body.name, 60).trim();
    const topic = str(body.topic, 80).trim();
    if (name.length < 3) return bad(es ? "Escribe un nombre de al menos 3 letras." : "Write a name of at least 3 characters.");
    if (topic.length < 3) return bad(es ? "Escribe un tema de estudio." : "Write a study topic.");
    if (containsContactInfo(name) || containsContactInfo(topic)) {
      return bad(es ? "No incluyas datos de contacto en el círculo." : "Do not include contact details in a circle.");
    }
    const circle = await createCircle({ userId: user.id, name, topic });
    await logActivity(user.id, "circle_created", circle.id);
    return NextResponse.json({ ok: true, circleId: circle.id, inviteCode: circle.invite_code });
  }

  if (action === "join") {
    if (!(await rateLimit(clientKey(request, `circle-join:${user.id}`), 12, 15 * 60 * 1000))) {
      return bad(es ? "Demasiados intentos de código. Espera unos minutos." : "Too many code attempts. Wait a few minutes.", 429);
    }
    const code = str(body.code, 20);
    if (code.trim().length < 4) return bad(es ? "Escribe un código de invitación válido." : "Enter a valid invite code.");
    const result = await joinCircleByCode(user.id, code);
    if (!result.ok) {
      return bad(
        result.error === "circle_full"
          ? es ? "Este círculo está completo (8 personas)." : "This circle is full (8 people)."
          : es ? "No encontramos un círculo con ese código." : "We could not find a circle with that code.",
        result.error === "circle_full" ? 409 : 404,
      );
    }
    await logActivity(user.id, "circle_joined", result.circleId);
    return NextResponse.json({ ok: true, circleId: result.circleId });
  }

  const circleId = str(body.circleId, 80);
  const circle = await getCircle(circleId);
  if (!circle) return bad("Unknown circle.", 404);
  if (!await isCircleMember(user.id, circleId)) {
    return bad(es ? "No perteneces a este círculo." : "You are not a member of this circle.", 403);
  }

  if (action === "leave") {
    if (circle.created_by === user.id) {
      // The owner closing their own circle removes it, including posts.
      await db.prepare("DELETE FROM circles WHERE id = ?").run(circleId);
      return NextResponse.json({ ok: true, deleted: true });
    }
    await leaveCircle(user.id, circleId);
    return NextResponse.json({ ok: true, deleted: false });
  }

  if (action === "post") {
    if (!(await rateLimit(clientKey(request, `circle-post:${user.id}`), 24, 60 * 60 * 1000))) {
      return bad(es ? "Demasiados mensajes en una hora. Intenta más tarde." : "Too many posts in one hour. Try again later.", 429);
    }
    const kindRaw = str(body.kind, 30);
    const kind = ["checkin", "discussion", "peer_feedback", "group_challenge"].includes(kindRaw) ? kindRaw : "checkin";
    const text = str(body.body, 600).trim();
    if (text.length < 2) return bad(es ? "Escribe un mensaje corto." : "Write a short message.");
    if (containsContactInfo(text)) {
      return bad(
        es
          ? "Por seguridad, no compartas correos, teléfonos ni enlaces personales en los círculos."
          : "For safety, do not share email addresses, phone numbers or personal links in circles.",
      );
    }
    const postId = await addCirclePost({ circleId, userId: user.id, kind, body: text });
    return NextResponse.json({ ok: true, postId });
  }

  if (action === "report") {
    if (!(await rateLimit(clientKey(request, `circle-report:${user.id}`), 20, 60 * 60 * 1000))) {
      return bad(es ? "Demasiados reportes en una hora." : "Too many reports in one hour.", 429);
    }
    const reason = str(body.reason, 300).trim();
    if (reason.length < 3) return bad(es ? "Explica brevemente el problema." : "Briefly explain the problem.");
    const postId = num(body.postId, 0) || null;
    const result = await reportCirclePost({
      circleId,
      postId: postId ? Math.trunc(postId) : null,
      reporterId: user.id,
      reason,
    });
    if (!result.ok) {
      return bad(
        result.duplicate
          ? es
            ? "Ya reportaste este mensaje. Un moderador lo revisará."
            : "You already reported this post. A moderator will review it."
          : es
            ? "No encontramos ese mensaje en este círculo."
            : "We could not find that post in this circle.",
        result.duplicate ? 409 : 404,
      );
    }
    return NextResponse.json({ ok: true, reported: true });
  }

  if (action === "goal") {
    const title = str(body.title, 120).trim();
    if (title.length < 3) return bad(es ? "Escribe una meta corta." : "Write a short goal.");
    const id = await upsertCircleGoal({
      circleId,
      userId: user.id,
      id: str(body.id, 80) || undefined,
      title,
      progress: Math.min(100, Math.max(0, Math.round(num(body.progress, 0)))),
    });
    if (!id) return bad("Could not save this goal.", 400);
    return NextResponse.json({ ok: true, id });
  }

  return bad("Unknown action.");
}

