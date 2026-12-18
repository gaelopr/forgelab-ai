import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const PORT = Number(process.env.EMAIL_TEST_PORT || 3019);
const BASE = `http://127.0.0.1:${PORT}`;
const APP_URL = "https://openlearn.example";
const tmpDir = mkdtempSync(path.join(os.tmpdir(), "openlearn-email-test-"));
const dbPath = path.join(tmpDir, "test.db");
const sent = [];
let mock = null;
let child = null;
let serverLog = "";

before(async () => {
  mock = createServer((request, response) => {
    let raw = "";
    request.on("data", (chunk) => {
      raw += chunk;
    });
    request.on("end", () => {
      let body = null;
      try {
        body = JSON.parse(raw);
      } catch {
        body = null;
      }
      sent.push({ method: request.method, url: request.url, authorization: request.headers.authorization, body });
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ id: `mock-${sent.length}` }));
    });
  });
  await new Promise((resolve) => mock.listen(0, "127.0.0.1", resolve));
  const mockPort = mock.address().port;

  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  child = spawn(process.execPath, [nextBin, "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NODE_ENV: "production",
      SEED_DEMO_DATA: "true",
      DATABASE_PATH: dbPath,
      GEMINI_API_KEY: "",
      EMAIL_DEV_MODE: "false",
      APP_URL,
      RESEND_API_KEY: "re_test_mock_key",
      RESEND_API_URL: `http://127.0.0.1:${mockPort}/emails`,
      EMAIL_FROM: "Openlearn Test <noreply@openlearn.test>",
      BACKUP_DIR: path.join(tmpDir, "backups"),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", (data) => {
    serverLog += data.toString();
  });
  child.stderr.on("data", (data) => {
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
  if (!ready) throw new Error(`Email test server did not start.\n${serverLog}`);
});

after(async () => {
  if (child) {
    child.kill();
    await new Promise((resolve) => setTimeout(resolve, 600));
  }
  if (mock) {
    await new Promise((resolve) => mock.close(resolve));
  }
  try {
    rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    // Windows may keep the SQLite file open briefly.
  }
});

async function call(pathname, options = {}) {
  const { method = "GET", body, cookie } = options;
  const response = await fetch(`${BASE}${pathname}`, {
    method,
    redirect: "manual",
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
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
  };
}

test("simulated Resend delivers working verification and reset links", async () => {
  const stamp = Date.now();
  const email = `mail-${stamp}@openlearn.test`;
  const password = "testpass123";

  const signup = await call("/api/auth/signup", {
    method: "POST",
    body: { name: "Email Learner", email, password },
  });
  assert.equal(signup.status, 200, signup.text);
  assert.equal(signup.json.verificationUrl, undefined, "production mode must not return the link in the response");
  assert.equal(sent.length, 1, "signup must send one email through Resend");

  const verifyMail = sent[0];
  assert.equal(verifyMail.method, "POST");
  assert.equal(verifyMail.url, "/emails");
  assert.equal(verifyMail.authorization, "Bearer re_test_mock_key");
  assert.equal(verifyMail.body.from, "Openlearn Test <noreply@openlearn.test>");
  assert.deepEqual(verifyMail.body.to, [email]);
  assert.equal(verifyMail.body.subject, "Verify your Openlearn email");
  const verifyMatch = verifyMail.body.text.match(/https:\/\/openlearn\.example\/verify-email\?token=([a-f0-9]+)/);
  assert.ok(verifyMatch, `verification email must include the verification link: ${verifyMail.body.text}`);
  const verifyToken = verifyMatch[1];
  const verified = await call("/api/auth/verify", { method: "POST", body: { token: verifyToken } });
  assert.equal(verified.status, 200, verified.text);
  const exported = await call("/api/export", { cookie: signup.cookie });
  assert.equal(exported.json.security.email_verified, 1, "verification link marks the email as verified");

  const forgot = await call("/api/auth/forgot", { method: "POST", body: { email } });
  assert.equal(forgot.status, 200, forgot.text);
  assert.equal(forgot.json.delivered, true, "Resend delivery is reported to the caller");
  assert.equal(forgot.json.resetUrl, undefined, "production mode must not return the reset link in the response");
  assert.equal(sent.length, 2, "forgot must send one email through Resend");

  const resetMail = sent[1];
  assert.equal(resetMail.authorization, "Bearer re_test_mock_key");
  assert.deepEqual(resetMail.body.to, [email]);
  assert.equal(resetMail.body.subject, "Reset your Openlearn password");
  const resetMatch = resetMail.body.text.match(/https:\/\/openlearn\.example\/reset-password\?token=([a-f0-9]+)/);
  assert.ok(resetMatch, `reset email must include the reset link: ${resetMail.body.text}`);
  const resetToken = resetMatch[1];

  const reset = await call("/api/auth/reset", {
    method: "POST",
    body: { token: resetToken, password: "newpass12345" },
  });
  assert.equal(reset.status, 200, reset.text);
  assert.equal(
    (await call("/api/auth/login", { method: "POST", body: { email, password } })).status,
    401,
    "the old password stops working",
  );
  assert.equal(
    (await call("/api/auth/login", { method: "POST", body: { email, password: "newpass12345" } })).status,
    200,
    "the new password from the reset link works",
  );
});
