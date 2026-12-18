import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const PORT = Number(process.env.TEST_PORT || 3017);
const BASE = `http://127.0.0.1:${PORT}`;
const remoteUrl = (process.env.TEST_DATABASE_URL || "").trim();
const remote = /^postgres(ql)?:\/\//i.test(remoteUrl);
const tmpDir = mkdtempSync(path.join(os.tmpdir(), "openlearn-test-"));
const dbPath = path.join(tmpDir, "test.db");
let child = null;
let serverLog = "";

before(async () => {
  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  child = spawn(
    process.execPath,
    [nextBin, "start", "-p", String(PORT), "-H", "127.0.0.1"],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        NODE_ENV: "production",
        SEED_DEMO_DATA: "true",
        DATABASE_PATH: remote ? "" : dbPath,
        DATABASE_URL: remote ? remoteUrl : "",
        DATABASE_SSL: remote ? (process.env.TEST_DATABASE_SSL || "") : "",
        GEMINI_API_KEY: "",
        COMMUNITY_ENABLED: "true",
        EMAIL_DEV_MODE: "true",
        BACKUP_DIR: path.join(tmpDir, "backups"),
      },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  child.stdout.on("data", (data) => {
    serverLog += data.toString();
  });
  child.stderr.on("data", (data) => {
    serverLog += data.toString();
  });
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`${BASE}/login`);
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {
      // Server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (!ready) throw new Error(`Test server did not start.\n${serverLog}`);
});

after(async () => {
  if (child) {
    child.kill();
    await new Promise((resolve) => setTimeout(resolve, 600));
  }
  try {
    rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    // Windows may keep the SQLite file open briefly.
  }
});

async function call(pathname, options = {}) {
  const { method = "GET", body, cookie, headers = {} } = options;
  const response = await fetch(`${BASE}${pathname}`, {
    method,
    redirect: "manual",
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let json = null;
  if ((response.headers.get("content-type") || "").includes("application/json")) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }
  const rawCookie = response.headers.getSetCookie?.()[0];
  return {
    status: response.status,
    json,
    text,
    cookie: rawCookie ? rawCookie.split(";")[0] : null,
    cacheControl: response.headers.get("cache-control") || "",
  };
}

async function signup(name, email) {
  const result = await call("/api/auth/signup", {
    method: "POST",
    body: { name, email, password: "testpass123" },
  });
  assert.equal(result.status, 200, result.text);
  assert.ok(result.cookie, "signup must set a session cookie");
  return result.cookie;
}

async function login(email, password) {
  const result = await call("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
  assert.equal(result.status, 200, result.text);
  assert.ok(result.cookie);
  return result.cookie;
}

function missingSpanish(value, at, output) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => missingSpanish(item, `${at}[${index}]`, output));
    return;
  }
  if (!value || typeof value !== "object") return;
  const hasEn = Object.prototype.hasOwnProperty.call(value, "en");
  const hasEs = Object.prototype.hasOwnProperty.call(value, "es");
  if (hasEn && typeof value.en === "string") {
    if (!hasEs || typeof value.es !== "string" || !value.es.trim()) output.push(at);
    else if (value.es.trim() === value.en.trim()) output.push(`${at} (same as English)`);
  }
  for (const [key, childValue] of Object.entries(value)) {
    missingSpanish(childValue, `${at}.${key}`, output);
  }
}

test("Openlearn 2.1 API flows", async (t) => {
  const stamp = Date.now();
  const admin = await login("admin@openlearn.app", "admin1234");

  await t.test("health endpoint reports the active database", async () => {
    const health = await call("/api/health");
    assert.equal(health.status, 200, health.text);
    assert.equal(health.json.status, "ok");
    assert.equal(health.json.database, remote ? "postgresql" : "sqlite");
  });

  await t.test("rate limits are stored in the database per client", async () => {
    const forwarded = `198.51.100.${Number(String(stamp).slice(-3)) % 200 + 1}`;
    for (let i = 0; i < 6; i += 1) {
      const allowed = await call("/api/auth/forgot", {
        method: "POST",
        body: { email: `nobody-${stamp}@openlearn.test` },
        headers: { "X-Forwarded-For": forwarded },
      });
      assert.equal(allowed.status, 200, allowed.text);
    }
    const blocked = await call("/api/auth/forgot", {
      method: "POST",
      body: { email: `nobody-${stamp}@openlearn.test` },
      headers: { "X-Forwarded-For": forwarded },
    });
    assert.equal(blocked.status, 429, blocked.text);
    const otherIp = await call("/api/auth/forgot", {
      method: "POST",
      body: { email: `nobody-${stamp}@openlearn.test` },
      headers: { "X-Forwarded-For": `${forwarded}.9` },
    });
    assert.equal(otherIp.status, 200, otherIp.text);
  });

  await t.test("cross-site mutations are blocked and API responses are private", async () => {
    const blocked = await call("/api/auth/login", {
      method: "POST",
      body: { email: "demo@openlearn.app", password: "demo1234" },
      headers: { Origin: "https://evil.example", "Sec-Fetch-Site": "cross-site" },
    });
    assert.equal(blocked.status, 403);
    const unauth = await call("/api/community");
    assert.equal(unauth.status, 401);
    const exported = await call("/api/export", { cookie: admin });
    assert.equal(exported.status, 200);
    assert.match(exported.cacheControl, /no-store/);
    const evilAdmin = await call("/api/admin/opportunities", {
      method: "POST",
      cookie: admin,
      headers: { Origin: "https://evil.example" },
      body: { action: "archive_record", id: "x" },
    });
    assert.equal(evilAdmin.status, 403);
  });

  await t.test("admin surfaces require an admin account", async () => {
    const learner = await signup("Learner One", `learner-${stamp}@openlearn.test`);
    assert.equal((await call("/api/admin/content-review", { method: "POST", cookie: learner, body: { contentType: "milestone", contentId: "fin-m1", status: "approved" } })).status, 403);
    assert.equal((await call("/api/admin/content-review", { cookie: learner })).status, 403);
    assert.equal((await call("/api/admin/moderation", { method: "POST", cookie: learner, body: { reportId: 1, action: "dismiss", notes: "nope" } })).status, 403);
    assert.equal((await call("/api/admin/community", { method: "POST", cookie: learner, body: { action: "save_challenge" } })).status, 403);
    assert.equal((await call("/api/admin/opportunities", { method: "POST", cookie: learner, body: { action: "override", opportunityId: "daad", status: "archived" } })).status, 403);
  });

  // Shared learner A used by the following flows.
  const emailA = `flow-${stamp}@openlearn.test`;
  const cookieA = await signup("Flow Learner", emailA);
  const onboard = await call("/api/onboarding", {
    method: "POST",
    cookie: cookieA,
    body: {
      goal: "finance",
      experience: "none",
      device: "android",
      connectivity: "limited",
      minutesPerDay: 30,
      contentLang: "es",
      uiLang: "es",
      aiLang: "es",
    },
  });
  assert.equal(onboard.status, 200, onboard.text);
  assert.equal(onboard.json.pathId, "money-basics");

  await t.test("all learning paths have complete English and Spanish localized fields", async () => {
    const pathIds = ["money-basics", "english-for-work", "spanish-for-work", "mathematics-daily-decisions", "python-expense-tracker", "web-productivity-app", "ai-data-analyzer"];
    for (const pathId of pathIds) {
      const content = await call(`/api/content/${pathId}`, { cookie: cookieA });
      assert.equal(content.status, 200, `content ${pathId}`);
      const missing = [];
      missingSpanish(content.json?.path, pathId, missing);
      assert.deepEqual(missing, [], `missing Spanish fields in ${pathId}: ${missing.slice(0, 8).join(", ")}`);
    }
  });

  await t.test("offline sync validates work, is idempotent and preserves conflicts", async () => {
    const fake = await call("/api/progress/sync", {
      method: "POST",
      cookie: cookieA,
      body: {
        items: [
          {
            eventId: "fake-complete-1",
            kind: "progress",
            milestoneId: "fin-m1",
            status: "completed",
            score: 100,
            evidence: JSON.stringify({ code: "", output: "" }),
            reflection: "This reflection is long enough but the checks did not pass.",
            updatedAt: Date.now(),
          },
        ],
      },
    });
    assert.equal(fake.status, 200, fake.text);
    assert.equal(fake.json.applied, 1);
    let exported = await call("/api/export", { cookie: cookieA });
    let fin = exported.json.progress.find((row) => row.milestone_id === "fin-m1");
    assert.equal(fin.status, "in_progress", "unchecked offline completion must stay in progress");
    assert.equal(fin.score, 0, "client score must be ignored");

    await new Promise((resolve) => setTimeout(resolve, 10));
    const validAt = Date.now();
    const valid = await call("/api/progress/sync", {
      method: "POST",
      cookie: cookieA,
      body: {
        items: [
          {
            eventId: "valid-complete-1",
            kind: "progress",
            milestoneId: "fin-m1",
            status: "completed",
            score: 100,
            evidence: JSON.stringify({
              code: "Income 200\nFood 80\nTransport 30\nTotal expenses 130\nLeft for savings 70",
              output: "",
            }),
            reflection: "I learned how to list income and expenses with real numbers.",
            updatedAt: validAt,
          },
        ],
      },
    });
    assert.equal(valid.status, 200, valid.text);
    exported = await call("/api/export", { cookie: cookieA });
    fin = exported.json.progress.find((row) => row.milestone_id === "fin-m1");
    assert.equal(fin.status, "completed");
    assert.equal(fin.score, 100);

    const duplicate = await call("/api/progress/sync", {
      method: "POST",
      cookie: cookieA,
      body: {
        items: [
          {
            eventId: "valid-complete-1",
            kind: "progress",
            milestoneId: "fin-m1",
            status: "completed",
            evidence: JSON.stringify({
              code: "Income 200\nFood 80\nTransport 30\nTotal expenses 130\nLeft for savings 70",
              output: "",
            }),
            reflection: "I learned how to list income and expenses with real numbers.",
            updatedAt: validAt + 500,
          },
        ],
      },
    });
    assert.equal(duplicate.json.duplicates, 1);
    assert.equal(duplicate.json.applied, 0);

    const older = await call("/api/progress/sync", {
      method: "POST",
      cookie: cookieA,
      body: {
        items: [
          {
            eventId: "older-reflection-1",
            kind: "reflection",
            milestoneId: "fin-m1",
            reflection: "An older reflection that must not overwrite newer work.",
            updatedAt: validAt - 100000,
          },
        ],
      },
    });
    assert.equal(older.json.conflicts, 1);
    assert.equal(older.json.applied, 0);
    exported = await call("/api/export", { cookie: cookieA });
    fin = exported.json.progress.find((row) => row.milestone_id === "fin-m1");
    assert.match(fin.reflection, /list income and expenses/);
    assert.ok(exported.json.syncConflicts.some((row) => row.milestone_id === "fin-m1"));
  });

  await t.test("offline review ratings sync once and a duplicate event is skipped", async () => {
    const body = {
      items: [
        {
          eventId: "review-offline-1",
          kind: "review",
          milestoneId: "fin-m1",
          grade: "good",
          confidence: 4,
          correct: true,
          reviewedAt: Date.now(),
        },
      ],
    };
    const first = await call("/api/progress/sync", { method: "POST", cookie: cookieA, body });
    assert.equal(first.status, 200, first.text);
    assert.equal(first.json.applied, 1);
    const second = await call("/api/progress/sync", { method: "POST", cookie: cookieA, body });
    assert.equal(second.json.duplicates, 1);
    assert.equal(second.json.applied, 0);
    const online = await call("/api/review", {
      method: "POST",
      cookie: cookieA,
      body: { itemId: "fin-m1", grade: "easy", confidence: 5, correct: true },
    });
    assert.equal(online.status, 200, online.text);
    const exported = await call("/api/export", { cookie: cookieA });
    assert.equal(exported.json.reviewHistory.filter((row) => row.item_id === "fin-m1").length, 2);
  });

  await t.test("prepared companion works for every teaching mode and explanation variant", async () => {
    const replies = [];
    for (const mode of ["explain", "socratic", "practice", "debug", "mentor"]) {
      const result = await call("/api/tutor", {
        method: "POST",
        cookie: cookieA,
        body: { message: "No entiendo esto", milestoneId: "fin-m1", teachingMode: mode },
      });
      assert.equal(result.status, 200, result.text);
      assert.equal(result.json.mode, "prepared");
      assert.ok(result.json.reply.length > 40);
      replies.push(result.json.reply);
    }
    assert.equal(new Set(replies).size, 5, "each teaching mode needs a different prepared reply");
    for (const variant of ["simpler", "real_world", "diagram", "smaller_steps", "practice_question", "why_matters"]) {
      const result = await call("/api/tutor", {
        method: "POST",
        cookie: cookieA,
        body: { message: "Muéstrame otra forma", milestoneId: "fin-m1", teachingMode: "explain", explainDifferently: variant },
      });
      assert.equal(result.status, 200);
      assert.equal(result.json.mode, "prepared");
      assert.ok(result.json.reply.length > 30);
    }
    assert.match(replies[0], /Empecemos de nuevo/, "confusion gets a dedicated calm fallback");
    const history = await call("/api/tutor", { cookie: cookieA });
    assert.equal(history.status, 200);
    assert.ok(history.json.messages.length >= 11);
  });

  await t.test("settings persist and data export includes new stores", async () => {
    const save = await call("/api/settings", {
      method: "POST",
      cookie: cookieA,
      body: { reading_width: "compact", reading_mode: "calm", low_bandwidth: true, high_contrast: true },
    });
    assert.equal(save.status, 200, save.text);
    const exported = await call("/api/export", { cookie: cookieA });
    assert.equal(exported.json.profile.reading_width, "compact");
    assert.equal(exported.json.profile.reading_mode, "calm");
    assert.equal(exported.json.profile.low_bandwidth, 1);
    assert.equal(exported.json.profile.high_contrast, 1);
    for (const key of ["memory", "submissions", "drafts", "companionMessages", "reviewHistory", "syncConflicts", "circles", "communityContributions"]) {
      assert.ok(Object.prototype.hasOwnProperty.call(exported.json, key), `export needs ${key}`);
    }
  });

  await t.test("content review workflow records reviewer, date and notes", async () => {
    const save = await call("/api/admin/content-review", {
      method: "POST",
      cookie: admin,
      body: { contentType: "milestone", contentId: "fin-m1", status: "approved", notes: "Checked objectives, checks and Spanish text." },
    });
    assert.equal(save.status, 200, save.text);
    assert.equal(save.json.review.status, "approved");
    assert.ok(save.json.review.reviewer_name);
    assert.ok(save.json.review.reviewed_at);
    assert.equal(save.json.review.review_notes, "Checked objectives, checks and Spanish text.");
    const list = await call("/api/admin/content-review", { cookie: admin });
    assert.equal(list.status, 200);
    const row = list.json.reviews.find((item) => item.content_type === "milestone" && item.content_id === "fin-m1");
    assert.equal(row.status, "approved");
    assert.ok(row.reviewer_id);
    const bad = await call("/api/admin/content-review", {
      method: "POST",
      cookie: admin,
      body: { contentType: "milestone", contentId: "fin-m1", status: "needs_revision", notes: "" },
    });
    assert.equal(bad.status, 400);
  });

  const emailB = `other-${stamp}@openlearn.test`;
  const cookieB = await signup("Other Learner", emailB);
  const createdCircle = await call("/api/circles", {
    method: "POST",
    cookie: cookieA,
    body: { action: "create", name: "Budget study group", topic: "Monthly budgets" },
  });
  assert.equal(createdCircle.status, 200, createdCircle.text);
  const circleId = createdCircle.json.circleId;

  await t.test("circle privacy, report limits and moderation", async () => {
    assert.equal(
      (await call("/api/circles", { method: "POST", cookie: cookieB, body: { action: "post", circleId, body: "I am not a member" } })).status,
      403,
    );
    assert.equal(
      (await call("/api/circles", { method: "POST", cookie: cookieA, body: { action: "post", circleId, body: "Email me at learner@example.com" } })).status,
      400,
    );
    const postText = "My budget question: how much should I save each week?";
    const posted = await call("/api/circles", { method: "POST", cookie: cookieA, body: { action: "post", circleId, body: postText } });
    assert.equal(posted.status, 200, posted.text);
    const postId = posted.json.postId;
    const report = await call("/api/circles", {
      method: "POST",
      cookie: cookieA,
      body: { action: "report", circleId, postId, reason: "Test report for moderation flow" },
    });
    assert.equal(report.status, 200, report.text);
    const duplicate = await call("/api/circles", {
      method: "POST",
      cookie: cookieA,
      body: { action: "report", circleId, postId, reason: "Same report again" },
    });
    assert.equal(duplicate.status, 409);
    const pageBefore = await call(`/circles/${circleId}`, { cookie: cookieA });
    assert.equal(pageBefore.status, 200);
    assert.ok(pageBefore.text.includes("how much should I save"), "member sees the post before moderation");
    const pageB = await call(`/circles/${circleId}`, { cookie: cookieB });
    assert.equal(pageB.status, 200);
    assert.ok(!pageB.text.includes(postText), "non-member must not see private posts");

    const adminPage = await call("/admin", { cookie: admin });
    assert.equal(adminPage.status, 200, adminPage.text.slice(0, 300));
    const reports = await call("/api/admin/moderation", { cookie: admin });
    assert.equal(reports.status, 200, reports.text);
    const found = reports.json.reports.find((item) => item.reason === "Test report for moderation flow");
    assert.ok(found, "new report is listed for admins");
    assert.equal(found.status, "open");
    const reportId = found.id;

    const remove = await call("/api/admin/moderation", {
      method: "POST",
      cookie: admin,
      body: { reportId, action: "remove_post", notes: "Off-topic test post in a learning circle." },
    });
    assert.equal(remove.status, 200, remove.text);
    assert.equal(remove.json.report.status, "resolved");
    assert.equal(remove.json.report.moderator_action, "remove_post");
    const pageAfter = await call(`/circles/${circleId}`, { cookie: cookieA });
    assert.equal(pageAfter.status, 200);
    assert.ok(!pageAfter.text.includes(postText), "moderated post is hidden from members");
  });

  await t.test("opportunity admin keeps unverified and archived records away from learners", async () => {
    const archived = await call("/api/admin/opportunities", {
      method: "POST",
      cookie: admin,
      body: { action: "override", opportunityId: "daad", status: "archived", notes: "Temporary test archive." },
    });
    assert.equal(archived.status, 200, archived.text);
    assert.equal(
      (await call("/api/opportunities/save", { method: "POST", cookie: cookieA, body: { opportunityId: "daad", save: true } })).status,
      404,
    );
    const restored = await call("/api/admin/opportunities", {
      method: "POST",
      cookie: admin,
      body: { action: "override", opportunityId: "daad", status: "verified", notes: "Test restore.", verifyNow: true },
    });
    assert.equal(restored.status, 200, restored.text);
    assert.ok(restored.json.override.last_verified_at);
    assert.equal(
      (await call("/api/opportunities/save", { method: "POST", cookie: cookieA, body: { opportunityId: "daad", save: true } })).status,
      200,
    );

    const baseRecord = {
      action: "save_record",
      name: "Test verified training record",
      organization: "Example Test Organization",
      url: "https://example.org/official-program",
      category: "certification",
      countryEn: "Testland",
      countryEs: "Testlandia",
      typeEn: "Free course",
      typeEs: "Curso gratuito",
      eligibilityEn: "Open to secondary students in Testland.",
      eligibilityEs: "Abierto a estudiantes de secundaria en Testlandia.",
      requirementsEn: "Access to a computer.",
      requirementsEs: "Acceso a una computadora.",
      deadlineEn: "Check the official page.",
      deadlineEs: "Revisa la página oficial.",
      deadlineIso: "2099-12-31",
      coverageEn: "Free.",
      coverageEs: "Gratis.",
      interests: "study, technology",
      levels: ["secondary"],
      coverageType: "full",
    };
    assert.equal(
      (await call("/api/admin/opportunities", { method: "POST", cookie: admin, body: { ...baseRecord, url: "http://example.org/free" } })).status,
      400,
    );
    const created = await call("/api/admin/opportunities", {
      method: "POST",
      cookie: admin,
      body: { ...baseRecord, status: "unverified", verifyNow: false },
    });
    assert.equal(created.status, 200, created.text);
    const id = created.json.record.id;
    assert.equal(created.json.record.status, "unverified");
    assert.equal(
      (await call("/api/opportunities/save", { method: "POST", cookie: cookieA, body: { opportunityId: id, save: true } })).status,
      404,
      "unverified records are hidden",
    );
    const verified = await call("/api/admin/opportunities", {
      method: "POST",
      cookie: admin,
      body: { action: "set_record_status", id, status: "verified", verifyNow: true },
    });
    assert.equal(verified.status, 200, verified.text);
    assert.ok(verified.json.record.verified_at);
    assert.equal(
      (await call("/api/opportunities/save", { method: "POST", cookie: cookieA, body: { opportunityId: id, save: true } })).status,
      200,
    );
    const late = await call("/api/admin/opportunities", {
      method: "POST",
      cookie: admin,
      body: { action: "archive_record", id },
    });
    assert.equal(late.status, 200, late.text);
    assert.equal(
      (await call("/api/opportunities/save", { method: "POST", cookie: cookieA, body: { opportunityId: id, save: true } })).status,
      404,
    );
  });

  await t.test("community impact pilot verifies partners and contribution evidence", async () => {
    const challengeBody = {
      action: "save_challenge",
      title: "Build a simple budget guide for a local group",
      organization: "Example Community Partner",
      descriptionEn: "Create a one-page budget guide for families.",
      descriptionEs: "Crea una guía de presupuesto de una página para familias.",
      deliverableEn: "A one-page PDF guide.",
      deliverableEs: "Una guía PDF de una página.",
      skills: "fin-budget, fin-percent",
      pathIds: ["money-basics"],
      difficulty: "beginner",
      hoursPerWeek: 2,
      locationScope: "remote",
      status: "published",
      verifiedPartner: false,
    };
    assert.equal(
      (await call("/api/admin/community", { method: "POST", cookie: admin, body: challengeBody })).status,
      400,
      "unverified partner cannot publish",
    );
    const created = await call("/api/admin/community", {
      method: "POST",
      cookie: admin,
      body: { ...challengeBody, verifiedPartner: true },
    });
    assert.equal(created.status, 200, created.text);
    const challengeId = created.json.challenge.id;
    const list = await call("/api/community", { cookie: cookieA });
    assert.equal(list.status, 200, list.text);
    assert.ok(list.json.challenges.some((item) => item.id === challengeId));
    const interest = await call("/api/community", {
      method: "POST",
      cookie: cookieA,
      body: { challengeId, message: "I can build a simple budget guide and have 2 hours each week." },
    });
    assert.equal(interest.status, 200, interest.text);
    assert.equal(
      (await call("/api/community", {
        method: "POST",
        cookie: cookieA,
        body: { challengeId, message: "I can build a simple budget guide and have 2 hours each week." },
      })).status,
      409,
    );
    const mine = await call("/api/community", { cookie: cookieA });
    const contribution = mine.json.interests.find((item) => item.challenge_id === challengeId);
    assert.ok(contribution);
    assert.equal(
      (await call("/api/admin/community", {
        method: "POST",
        cookie: admin,
        body: { action: "update_interest", id: contribution.id, status: "completed", verification: "organization_verified", orgFeedback: "" },
      })).status,
      400,
      "organization verification needs recorded partner feedback",
    );
    const updated = await call("/api/admin/community", {
      method: "POST",
      cookie: admin,
      body: {
        action: "update_interest",
        id: contribution.id,
        status: "completed",
        verification: "organization_verified",
        orgFeedback: "Partner confirmed the guide was delivered and useful.",
      },
    });
    assert.equal(updated.status, 200, updated.text);
    assert.equal(updated.json.interest.verification, "organization_verified");
    const page = await call("/community", { cookie: cookieA });
    assert.equal(page.status, 200);
    assert.ok(page.text.includes("Partner confirmed the guide was delivered and useful."));
    const archived = await call("/api/admin/community", {
      method: "POST",
      cookie: admin,
      body: { ...challengeBody, id: challengeId, verifiedPartner: true, status: "archived" },
    });
    assert.equal(archived.status, 200, archived.text);
    const afterArchive = await call("/api/community", { cookie: cookieA });
    assert.ok(!afterArchive.json.challenges.some((item) => item.id === challengeId));
  });

  await t.test("sign-up validation, sign-in and sign-out sessions work", async () => {
    const email = `auth-${stamp}@openlearn.test`;
    const created = await call("/api/auth/signup", {
      method: "POST",
      body: { name: "Auth Learner", email, password: "testpass123" },
    });
    assert.equal(created.status, 200, created.text);
    assert.equal(created.json.redirect, "/onboarding");
    const duplicate = await call("/api/auth/signup", {
      method: "POST",
      body: { name: "Auth Learner", email, password: "testpass123" },
    });
    assert.equal(duplicate.status, 409);
    const short = await call("/api/auth/signup", {
      method: "POST",
      body: { name: "Short", email: `short-${stamp}@openlearn.test`, password: "123" },
    });
    assert.equal(short.status, 400);
    const wrong = await call("/api/auth/login", {
      method: "POST",
      body: { email, password: "wrongpass123" },
    });
    assert.equal(wrong.status, 401);
    const good = await call("/api/auth/login", {
      method: "POST",
      body: { email, password: "testpass123" },
    });
    assert.equal(good.status, 200, good.text);
    assert.ok(good.cookie);
    assert.equal((await call("/api/export", { cookie: good.cookie })).status, 200);
    const out = await call("/api/auth/logout", { method: "POST", cookie: good.cookie });
    assert.ok([200, 303].includes(out.status), out.text);
    assert.equal((await call("/api/export", { cookie: good.cookie })).status, 401);
    const page = await call("/dashboard");
    assert.ok([302, 303, 307, 308].includes(page.status), "signed-out dashboard must redirect to sign in");
  });

  await t.test("password recovery, email verification and guardian consent work", async () => {
    const email = `recover-${stamp}@openlearn.test`;
    const guardian = `parent-${stamp}@openlearn.test`;
    const missingGuardian = await call("/api/auth/signup", {
      method: "POST",
      body: { name: "Young Learner", email, password: "testpass123", ageGroup: "child" },
    });
    assert.equal(missingGuardian.status, 400, "children under 13 need a guardian email");
    const noConsent = await call("/api/auth/signup", {
      method: "POST",
      body: { name: "Young Learner", email, password: "testpass123", ageGroup: "child", guardianEmail: guardian },
    });
    assert.equal(noConsent.status, 400, "children under 13 need guardian consent");
    const child = await call("/api/auth/signup", {
      method: "POST",
      body: {
        name: "Young Learner",
        email,
        password: "testpass123",
        ageGroup: "child",
        guardianEmail: guardian,
        guardianConsent: true,
      },
    });
    assert.equal(child.status, 200, child.text);
    assert.ok(child.json.verificationUrl, "dev email mode returns the verification link");
    const verifyToken = new URL(child.json.verificationUrl).searchParams.get("token");
    const verified = await call("/api/auth/verify", { method: "POST", body: { token: verifyToken } });
    assert.equal(verified.status, 200, verified.text);
    assert.equal(
      (await call("/api/auth/verify", { method: "POST", body: { token: verifyToken } })).status,
      400,
      "verification tokens are single use",
    );

    const unknown = await call("/api/auth/forgot", {
      method: "POST",
      body: { email: `nobody-${stamp}@openlearn.test` },
    });
    assert.equal(unknown.status, 200, "unknown email gets the same public answer");
    assert.ok(!unknown.json.resetUrl, "unknown email must not reveal a link");
    const forgot = await call("/api/auth/forgot", { method: "POST", body: { email } });
    assert.equal(forgot.status, 200, forgot.text);
    assert.ok(forgot.json.resetUrl, "existing account gets a reset link in dev mode");
    const resetToken = new URL(forgot.json.resetUrl).searchParams.get("token");
    const reset = await call("/api/auth/reset", {
      method: "POST",
      body: { token: resetToken, password: "newpass12345" },
    });
    assert.equal(reset.status, 200, reset.text);
    assert.equal(
      (await call("/api/auth/reset", { method: "POST", body: { token: resetToken, password: "another12345" } })).status,
      400,
      "reset tokens are single use",
    );
    assert.equal(
      (await call("/api/auth/login", { method: "POST", body: { email, password: "testpass123" } })).status,
      401,
      "old password stops working",
    );
    const relogin = await call("/api/auth/login", { method: "POST", body: { email, password: "newpass12345" } });
    assert.equal(relogin.status, 200, relogin.text);
    const exported = await call("/api/export", { cookie: relogin.cookie });
    assert.equal(exported.json.security.email_verified, 1);
    assert.equal(exported.json.security.age_group, "child");
    assert.equal(exported.json.security.guardian_email, guardian);
    assert.ok(exported.json.security.guardian_consent_at);

    const freshEmail = `verify-${stamp}@openlearn.test`;
    const fresh = await signup("Verify Learner", freshEmail);
    const resend = await call("/api/auth/verify/send", { method: "POST", cookie: fresh, body: {} });
    assert.equal(resend.status, 200, resend.text);
    assert.ok(resend.json.verificationUrl, "unverified accounts can request a new link");
  });

  await t.test("prepared companion answers in English for an English tutor profile", async () => {
    const englishCookie = await login("demo@openlearn.app", "demo1234");
    const reply = await call("/api/tutor", {
      method: "POST",
      cookie: englishCookie,
      body: { message: "I do not understand this", milestoneId: "eng-m1", teachingMode: "explain" },
    });
    assert.equal(reply.status, 200, reply.text);
    assert.equal(reply.json.mode, "prepared");
    assert.ok(reply.json.reply.length > 40);
    assert.ok(!/Empecemos de nuevo/.test(reply.json.reply), "English profile should not get the Spanish fallback");
  });

  await t.test("lesson completion stays honest, creates private evidence and opens the portfolio only when public", async () => {
    const code = "My savings plan uses a 15% goal each month and I will track every expense with a total so the plan stays useful for my family.";
    const missingReflection = await call("/api/progress", {
      method: "POST",
      cookie: cookieA,
      body: { milestoneId: "fin-m2", code, output: "", reflection: "", complete: true },
    });
    assert.equal(missingReflection.status, 200, missingReflection.text);
    assert.equal(missingReflection.json.status, "in_progress", "reflection is required to complete");
    assert.equal(missingReflection.json.projectCompleted, false);

    const weak = await call("/api/progress", {
      method: "POST",
      cookie: cookieA,
      body: { milestoneId: "fin-m2", code: "savings", output: "", reflection: "I made a short plan for my savings.", complete: true },
    });
    assert.equal(weak.status, 200, weak.text);
    assert.equal(weak.json.allPassed, false);
    assert.equal(weak.json.status, "in_progress");

    const done = await call("/api/progress", {
      method: "POST",
      cookie: cookieA,
      body: {
        milestoneId: "fin-m2",
        code,
        output: "",
        reflection: "I learned to plan savings with a percentage and a clear goal.",
        complete: true,
      },
    });
    assert.equal(done.status, 200, done.text);
    assert.equal(done.json.status, "completed");
    assert.equal(done.json.projectCompleted, true);

    const beforePublish = await call("/api/export", { cookie: cookieA });
    const entry = beforePublish.json.portfolio.find((row) => row.project_id === "money-monthly-budget");
    assert.ok(entry, "finishing the project creates a portfolio entry");
    assert.equal(entry.is_public, 0, "new portfolio entries start private");
    const privatePage = await call(`/p/${entry.id}`);
    assert.equal(privatePage.status, 404, "a private entry is not public");

    const saved = await call("/api/portfolio", {
      method: "POST",
      cookie: cookieA,
      body: {
        projectId: "money-monthly-budget",
        summary: "A simple monthly budget with income, expenses and savings.",
        reflection: "I learned to separate needs from wants.",
        deliverable: "",
        isPublic: false,
      },
    });
    assert.equal(saved.status, 200, saved.text);
    assert.equal((await call(`/p/${saved.json.id}`)).status, 404);

    const published = await call("/api/portfolio", {
      method: "POST",
      cookie: cookieA,
      body: {
        projectId: "money-monthly-budget",
        summary: "A simple monthly budget with income, expenses and savings.",
        reflection: "I learned to separate needs from wants.",
        deliverable: "",
        isPublic: true,
      },
    });
    assert.equal(published.status, 200, published.text);
    const publicPage = await call(`/p/${published.json.id}`);
    assert.equal(publicPage.status, 200);
    assert.match(publicPage.text, /simple monthly budget/);
    assert.ok(!publicPage.text.includes(emailA), "public page must never show the learner email");
    assert.match(publicPage.text, /Not an official accreditation/);
  });

  await t.test("every published path has content and learner routes render without errors", async () => {
    const routes = [
      "/dashboard",
      "/paths",
      "/paths/money-basics",
      "/portfolio",
      "/projects",
      "/workspace",
      "/practice",
      "/review",
      "/tutor",
      "/learning",
      "/skills",
      "/knowledge",
      "/settings",
      "/classes",
      "/forgot-password",
      "/reset-password",
      "/verify-email",
      "/offline",
      "/worlds/mathematics",
      "/worlds/reading",
      "/worlds/science",
      "/worlds/creativity",
      "/worlds/inventors",
    ];
    for (const route of routes) {
      const page = await call(route, { cookie: cookieA });
      assert.equal(page.status, 200, `${route} returned ${page.status}`);
      assert.ok(!page.text.includes("The page stopped here"), `${route} rendered the error boundary`);
    }
    for (const pathId of ["money-basics", "english-for-work", "spanish-for-work", "mathematics-daily-decisions", "python-expense-tracker", "web-productivity-app", "ai-data-analyzer"]) {
      const content = await call(`/api/content/${pathId}`, { cookie: cookieA });
      assert.equal(content.status, 200, `content ${pathId}`);
      assert.ok(content.json.path.stages.length > 0, `${pathId} needs at least one stage`);
      assert.ok(content.json.path.stages[0].project.milestones.length > 0, `${pathId} needs milestones`);
    }
    const spanish = await call("/paths/spanish-for-work", { cookie: cookieA });
    assert.equal(spanish.status, 200, "the Spanish path is published");
    const unknownPath = await call("/paths/not-a-real-path", { cookie: cookieA });
    assert.equal(unknownPath.status, 404, "unknown paths stay unpublished");
  });

  await t.test("learner screens expose warm guidance, accessibility landmarks and privacy notices", async () => {
    const dashboard = await call("/dashboard", { cookie: cookieA });
    assert.equal(dashboard.status, 200);
    assert.match(dashboard.text, /Saltar al contenido/, "skip link must be present");
    assert.match(dashboard.text, /Tu siguiente paso/, "dashboard shows a concrete next step");
    assert.match(dashboard.text, /Tus habilidades/, "dashboard shows evidence-based skills");
    const portfolio = await call("/portfolio", { cookie: cookieA });
    assert.equal(portfolio.status, 200);
    assert.match(portfolio.text, /Tú decides quién lo ve/);
    const review = await call("/review", { cookie: cookieA });
    assert.equal(review.status, 200);
    assert.match(review.text, /Recuerda un poco/);
    const loginPage = await call("/login");
    assert.equal(loginPage.status, 200);
    assert.match(loginPage.text, /step into your world/i);
    assert.match(loginPage.text, /aria-hidden="true"/);
    const forgotPage = await call("/forgot-password");
    assert.equal(forgotPage.status, 200);
    assert.match(forgotPage.text, /Recover your account/i);
  });

  await t.test("learner routes pass an automated accessibility markup scan", async () => {
    const routes = [
      "/dashboard",
      "/paths",
      "/portfolio",
      "/projects",
      "/settings",
      "/tutor",
      "/classes",
      "/learn/english-for-work/eng-m1",
    ];
    for (const route of routes) {
      const page = await call(route, { cookie: cookieA });
      assert.equal(page.status, 200, `${route} returned ${page.status}`);
      assert.match(page.text, /<html[^>]+lang="(en|es)"/, `${route} needs a document language`);
      const h1s = page.text.match(/<h1[\s>]/g) || [];
      assert.equal(h1s.length, 1, `${route} needs exactly one h1 (found ${h1s.length})`);
      assert.match(page.text, /class="skip-link"/, `${route} needs a skip link`);
      const images = page.text.match(/<img[^>]*>/g) || [];
      for (const image of images) {
        assert.match(image, /alt=/, `${route} has an image without alt text`);
      }
      assert.ok(!/<button[^>]*>\s*<\/button>/.test(page.text), `${route} has an empty button`);
    }
  });

  await t.test("end-to-end learner journey: signup, onboarding, lessons, portfolio and public page", async () => {
    const email = `journey-${stamp}@openlearn.test`;
    const created = await call("/api/auth/signup", {
      method: "POST",
      body: { name: "Journey Learner", email, password: "testpass123" },
    });
    assert.equal(created.status, 200, created.text);
    const cookie = created.cookie;
    const onboarding = await call("/api/onboarding", {
      method: "POST",
      cookie,
      body: {
        goal: "english",
        experience: "none",
        device: "android",
        connectivity: "limited",
        minutesPerDay: 20,
        contentLang: "es",
        uiLang: "es",
        aiLang: "es",
      },
    });
    assert.equal(onboarding.status, 200, onboarding.text);
    assert.equal(onboarding.json.pathId, "english-for-work");

    const firstCode =
      "Subject: Question about the shop assistant job\nDear Ms. Lopez,\nI am writing about the shop assistant job. I can work on weekends and I am ready to learn fast. Is the job still open?\nThank you,\nLuis";
    const first = await call("/api/progress", {
      method: "POST",
      cookie,
      body: {
        milestoneId: "eng-m1",
        code: firstCode,
        output: "",
        reflection: "Escribí un correo corto con las cinco partes y una pregunta clara.",
        complete: true,
      },
    });
    assert.equal(first.status, 200, first.text);
    assert.equal(first.json.allPassed, true, first.text);
    assert.equal(first.json.status, "completed");

    const secondCode =
      "Hi, my name is Ana. I live in a small town near the city. I can fix bicycles and I helped my uncle in his shop every weekend. I want to learn English to get a good job at a hotel. I am ready to learn fast and work with a team.";
    const second = await call("/api/progress", {
      method: "POST",
      cookie,
      body: {
        milestoneId: "eng-m2",
        code: secondCode,
        output: "",
        reflection: "Aprendí a presentarme con tres párrafos cortos y claros.",
        complete: true,
      },
    });
    assert.equal(second.status, 200, second.text);
    assert.equal(second.json.allPassed, true, second.text);
    assert.equal(second.json.status, "completed");
    assert.equal(second.json.projectCompleted, true);

    const exported = await call("/api/export", { cookie });
    assert.equal(exported.json.progress.filter((row) => row.status === "completed").length, 2);
    const entry = exported.json.portfolio.find((row) => row.project_id === "english-work-pack");
    assert.ok(entry, "finishing the project creates a private portfolio entry");
    const published = await call("/api/portfolio", {
      method: "POST",
      cookie,
      body: {
        projectId: "english-work-pack",
        summary: "A work email and a short introduction in English.",
        reflection: "Short sentences helped me write clearly.",
        deliverable: "",
        isPublic: true,
      },
    });
    assert.equal(published.status, 200, published.text);
    const publicPage = await call(`/p/${published.json.id}`);
    assert.equal(publicPage.status, 200);
    assert.match(publicPage.text, /work email and a short introduction/);
    assert.ok(!publicPage.text.includes(email), "public page must never show the learner email");
  });

  await t.test("educator classes, join codes and assignments work without exposing other students", async () => {
    const educator = await login("educator@openlearn.app", "educator1234");
    const created = await call("/api/classes", {
      method: "POST",
      cookie: educator,
      body: { action: "create", name: `Test Class ${stamp}` },
    });
    assert.equal(created.status, 200, created.text);
    const klass = created.json.class;
    assert.ok(klass.join_code);
    assert.equal(
      (await call("/api/classes", { method: "POST", cookie: cookieA, body: { action: "create", name: "No permission class" } })).status,
      403,
    );
    assert.equal(
      (await call("/api/classes", { method: "POST", cookie: cookieA, body: { action: "join", code: "ZZZZZZ" } })).status,
      404,
    );
    const joined = await call("/api/classes", { method: "POST", cookie: cookieA, body: { action: "join", code: klass.join_code } });
    assert.equal(joined.status, 200, joined.text);
    const joinedAgain = await call("/api/classes", { method: "POST", cookie: cookieA, body: { action: "join", code: klass.join_code } });
    assert.equal(joinedAgain.status, 200);
    assert.equal(joinedAgain.json.already, true);
    assert.equal(
      (await call("/api/classes", { method: "POST", cookie: cookieA, body: { action: "assign", classId: klass.id, pathId: "english-for-work", milestoneId: "eng-m2" } })).status,
      403,
    );
    const assigned = await call("/api/classes", {
      method: "POST",
      cookie: educator,
      body: {
        action: "assign",
        classId: klass.id,
        pathId: "english-for-work",
        milestoneId: "eng-m2",
        note: "Focus on clear sentences.",
        dueAt: Date.now() + 7 * 86400000,
      },
    });
    assert.equal(assigned.status, 200, assigned.text);
    assert.equal(
      (await call("/api/classes", { method: "POST", cookie: educator, body: { action: "assign", classId: klass.id, pathId: "english-for-work", milestoneId: "fin-m1" } })).status,
      400,
      "milestone must belong to the chosen path",
    );
    const studentView = await call("/api/classes", { cookie: cookieA });
    assert.equal(studentView.status, 200, studentView.text);
    assert.ok(studentView.json.classes.some((item) => item.id === klass.id));
    const assignment = studentView.json.assignments.find((item) => item.class_id === klass.id);
    assert.ok(assignment);
    assert.equal(assignment.milestone_id, "eng-m2");
    assert.equal(assignment.note, "Focus on clear sentences.");
    const educatorView = await call("/api/classes", { cookie: educator });
    const mine = educatorView.json.classes.find((item) => item.id === klass.id);
    assert.ok(mine);
    assert.ok(mine.members >= 1);
    const pageEd = await call("/classes", { cookie: educator });
    assert.equal(pageEd.status, 200);
    assert.ok(pageEd.text.includes(klass.join_code));
    const pageSt = await call("/classes", { cookie: cookieA });
    assert.equal(pageSt.status, 200);
    assert.ok(pageSt.text.includes("Focus on clear sentences."));
    const other = await call("/api/classes", { cookie: cookieB });
    assert.ok(!other.json.assignments.some((item) => item.class_id === klass.id), "students outside the class do not see assignments");
  });

  await t.test("account isolation, export and deletion", async () => {
    const listed = await call("/api/export", { cookie: cookieB });
    assert.equal(listed.status, 200);
    assert.equal(listed.json.circles.length, 0, "another learner's circles must not appear");
    assert.equal(listed.json.progress.length, 0);
    const remove = await call("/api/account/delete", {
      method: "POST",
      cookie: cookieB,
      body: { confirm: "DELETE" },
    });
    assert.equal(remove.status, 200, remove.text);
    const afterDelete = await call("/api/export", { cookie: cookieB });
    assert.equal(afterDelete.status, 401);
  });

  await t.test("admin maintenance backs up and prunes, and stays closed to learners", async () => {
    assert.equal(
      (await call("/api/admin/maintenance", { method: "POST", cookie: cookieA, body: { action: "backup" } })).status,
      403,
    );
    if (remote) {
      const backup = await call("/api/admin/maintenance", { method: "POST", cookie: admin, body: { action: "backup" } });
      assert.equal(backup.status, 400, "remote backups use the provider or pg_dump");
      const status = await call("/api/admin/maintenance", { cookie: admin });
      assert.equal(status.status, 200, status.text);
      assert.equal(status.json.remote, true);
      assert.deepEqual(status.json.backups, []);
    } else {
      const backup = await call("/api/admin/maintenance", { method: "POST", cookie: admin, body: { action: "backup" } });
      assert.equal(backup.status, 200, backup.text);
      assert.ok(backup.json.backup.bytes > 0);
      const status = await call("/api/admin/maintenance", { cookie: admin });
      assert.equal(status.status, 200, status.text);
      assert.ok(status.json.backups.some((item) => item.name === backup.json.backup.file.split(/[\\/]/).pop()));
    }
    const prune = await call("/api/admin/maintenance", { method: "POST", cookie: admin, body: { action: "prune" } });
    assert.equal(prune.status, 200, prune.text);
    assert.ok(prune.json.removed);
  });
});
