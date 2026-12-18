import { test, expect } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const PORT = Number(process.env.E2E_PORT || 3018);
const BASE = `http://127.0.0.1:${PORT}`;
const tmpDir = mkdtempSync(path.join(os.tmpdir(), "openlearn-e2e-"));
const dbPath = path.join(tmpDir, "e2e.db");
let child: ChildProcess | null = null;
let serverLog = "";

test.beforeAll(async () => {
  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  child = spawn(process.execPath, [nextBin, "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NODE_ENV: "production",
      SEED_DEMO_DATA: "true",
      DATABASE_PATH: dbPath,
      GEMINI_API_KEY: "",
      EMAIL_DEV_MODE: "true",
      BACKUP_DIR: path.join(tmpDir, "backups"),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout?.on("data", (data) => {
    serverLog += data.toString();
  });
  child.stderr?.on("data", (data) => {
    serverLog += data.toString();
  });
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt += 1) {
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
  if (!ready) throw new Error(`E2E server did not start.\n${serverLog}`);
});

test.afterAll(async () => {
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

const EMAIL_TEXT =
  "Subject: Question about the cleaner job\n" +
  "Dear Ms. Lopez,\n" +
  "I am writing to ask about the cleaner job. Is the morning shift still open? " +
  "I am available every weekday and I can start next week. Thank you for your time.\n" +
  "Ana";

const INTRO_TEXT =
  "Hello, my name is Ana and I live in Madrid. I can clean offices carefully and I know how to use " +
  "common cleaning machines. I am friendly, I arrive on time and I work well in a team. " +
  "My goal is to find a morning job near my home. I would like to learn more English to speak with my manager. " +
  "Thank you for reading my introduction.";

async function finishLesson(
  page: import("@playwright/test").Page,
  milestoneId: string,
  codeText: string,
  reflectionText: string,
) {
  await page.goto(`/learn/english-for-work/${milestoneId}`);
  const next = page.getByRole("button", { name: "Next", exact: true });
  for (let i = 0; i < 3; i += 1) {
    await next.click();
  }
  await page.locator("#lesson-code").fill(codeText);
  await page.getByRole("button", { name: "Check my work" }).click();
  await expect(page.getByText("Your work is ready.")).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.locator("#reflection").fill(reflectionText);
  await page.getByRole("button", { name: "Unlock next milestone" }).click();
  await expect(page.getByRole("heading", { name: "Milestone completed." })).toBeVisible();
}

test("registro, lección, portafolio público y sincronización sin conexión", async ({ page, context }) => {
  const stamp = Date.now();
  const email = `e2e-${stamp}@openlearn.test`;
  const password = "testpass123";

  // 1. Registro
  await page.goto("/signup");
  await page.locator("#name").fill("E2E Learner");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/onboarding");

  // 2. Onboarding: elegir inglés para el trabajo y saltar el diagnóstico
  await page.locator('input[name="goal"][value="english"]').check({ force: true });
  await page.getByRole("button", { name: "Create my starting plan" }).click();
  await page.waitForURL("**/diagnostic/english-for-work**");
  await page.getByRole("link", { name: "Skip for now" }).click();
  await page.waitForURL("**/paths/english-for-work");

  // 3. Completar lección (los dos hitos del proyecto de inglés)
  await finishLesson(
    page,
    "eng-m1",
    EMAIL_TEXT,
    "Writing a short email was hard because I wanted to be clear and polite.",
  );
  await finishLesson(
    page,
    "eng-m2",
    INTRO_TEXT,
    "I learned to present my skills and my goal in three short paragraphs.",
  );

  // 4. Portafolio público
  await page.goto("/portfolio");
  await page.getByText("Edit and share this entry").click();
  const summaryText = `Public summary created by the E2E test ${stamp}.`;
  const portfolioReflection = "I can write a clear email and introduce myself at work.";
  await page.locator('textarea[id^="summary-"]').fill(summaryText);
  await page.locator('textarea[id^="reflection-"]').fill(portfolioReflection);
  await page.locator('input[type="checkbox"]').check();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  const publicLink = page.locator('a[href^="/p/"]');
  await expect(publicLink).toBeVisible();
  const publicHref = await publicLink.getAttribute("href");
  expect(publicHref).toMatch(/^\/p\//);

  // Abrir el enlace público sin sesión y comprobar que no muestra el correo
  const visitor = await context.browser()!.newContext();
  const publicPage = await visitor.newPage();
  await publicPage.goto(`${BASE}${publicHref}`);
  await expect(publicPage.getByText(summaryText)).toBeVisible();
  await expect(publicPage.getByText(portfolioReflection)).toBeVisible();
  const publicHtml = await publicPage.content();
  expect(publicHtml).not.toContain(email);
  await visitor.close();

  // 5. Sincronización sin conexión
  await page.goto("/offline");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  const downloadButton = page.getByRole("button", { name: /Download.*English for work/i });
  await downloadButton.click();
  await expect(page.getByText(/is available offline\./)).toBeVisible();
  await expect(page.getByRole("link", { name: /Read offline.*English for work/i })).toBeVisible();

  await context.setOffline(true);
  await page.goto("/offline/read/english-for-work");
  await expect(page.getByRole("heading", { name: "English for work and daily life" })).toBeVisible();
  const offlineNote = `Offline reflection saved for sync ${stamp}.`;
  await page.locator("#offline-note-eng-m1").fill(offlineNote);
  await page.getByRole("button", { name: "Save for sync" }).first().click();
  await expect(page.getByText("Saved on this device. It will sync when you reconnect.")).toBeVisible();

  const outboxBefore = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("openlearn");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const count = await new Promise<number>((resolve, reject) => {
      const request = db.transaction("outbox", "readonly").objectStore("outbox").count();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return count;
  });
  expect(outboxBefore).toBe(1);

  await context.setOffline(false);

  await expect
    .poll(
      async () =>
        page.evaluate(async () => {
          const response = await fetch("/api/export");
          if (!response.ok) return null;
          const data = (await response.json()) as {
            progress?: { milestone_id: string; reflection: string }[];
          };
          return data.progress?.find((row) => row.milestone_id === "eng-m1")?.reflection ?? null;
        }),
      { timeout: 15_000 },
    )
    .toBe(offlineNote);

  const outboxAfter = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("openlearn");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const count = await new Promise<number>((resolve, reject) => {
      const request = db.transaction("outbox", "readonly").objectStore("outbox").count();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return count;
  });
  expect(outboxAfter).toBe(0);
});
