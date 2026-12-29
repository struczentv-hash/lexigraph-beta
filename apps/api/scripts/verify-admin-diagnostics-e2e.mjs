import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { PrismaService } from "../dist/prisma/prisma.service.js";
import { PasswordHasher } from "../dist/auth/password-hasher.service.js";

const port = 3189;
const baseUrl = `http://127.0.0.1:${port}/api`;
const prisma = new PrismaService();
const passwordHasher = new PasswordHasher();
const adminPassword = "ci-admin-diagnostic-password";
const userPassword = "ci-user-diagnostic-password";
const child = spawn(process.execPath, ["apps/api/dist/main.js"], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    PORT: String(port),
    JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET ?? "ci-only-test-secret-at-least-32-bytes-long",
    ADMIN_DIAGNOSTIC_PIN_PEPPER: "ci-only-admin-diagnostic-pepper-0123456789abcdef",
    CORS_ALLOWED_ORIGINS: "https://lexigraph-beta.struczentv.workers.dev",
    GEMINI_ENABLED: "false",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
child.stdout.on("data", chunk => { serverLog += chunk.toString(); });
child.stderr.on("data", chunk => { serverLog += chunk.toString(); });

let adminId = null;
let userId = null;
let configId = 1;
const assert = (condition, message) => { if (!condition) throw new Error(message); };

async function request(path, { method = "GET", token, body, expected = 200 } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const raw = await response.text();
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  assert(response.status === expected,
    `${method} ${path}: expected HTTP ${expected}, received ${response.status}; response=${raw}`);
  return { status: response.status, data };
}

async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`API exited early.\n${serverLog}`);
    try {
      if ((await fetch(`${baseUrl}/health`)).ok) return;
    } catch { /* API is still starting. */ }
    await delay(500);
  }
  throw new Error(`API did not become available.\n${serverLog}`);
}

async function login(username, password) {
  const { data } = await request("/auth/login", {
    method: "POST", body: { username, password }, expected: 200,
  });
  assert(typeof data.accessToken === "string" && typeof data.refreshToken === "string",
    "Login did not return the expected session tokens.");
  return data.accessToken;
}

try {
  await prisma.$connect();
  await waitForServer();

  // The preceding CI ownership E2E creates the single ADMIN. Rotate only the
  // ephemeral CI database credential so this test can exercise authenticated routes.
  let admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
  if (!admin) {
    const bootstrapped = await request("/auth/bootstrap-admin", {
      method: "POST",
      body: { username: `admin-diagnostic-${randomUUID()}`, password: adminPassword },
      expected: 201,
    });
    admin = await prisma.user.findUnique({ where: { id: bootstrapped.data.id } });
  } else {
    await prisma.authSession.deleteMany({ where: { userId: admin.id } });
    await prisma.user.update({
      where: { id: admin.id },
      data: { passwordHash: await passwordHasher.hash(adminPassword) },
    });
    admin = { ...admin, passwordHash: undefined };
  }
  adminId = admin.id;
  await prisma.adminDiagnosticAudit.deleteMany({ where: { adminUserId: adminId } });
  await prisma.adminDiagnosticConfig.deleteMany({ where: { id: configId } });

  let adminToken = await login(admin.username, adminPassword);
  const createdUser = await request("/users", {
    method: "POST",
    token: adminToken,
    body: { username: `diagnostic-user-${randomUUID()}`, password: userPassword },
    expected: 201,
  });
  userId = createdUser.data.id;
  const userToken = await login(createdUser.data.username, userPassword);

  await request("/admin-diagnostic/admin/settings", { expected: 401 });
  await request("/admin-diagnostic/admin/settings", { token: userToken, expected: 403 });
  const initialSettings = await request("/admin-diagnostic/admin/settings", { token: adminToken });
  assert(initialSettings.data.pinConfigured === false && initialSettings.data.pinAvailable === true,
    "A fresh Admin diagnostic configuration should report that PIN is unset but the server is ready.");
  await request("/admin-diagnostic/admin/pin", {
    method: "PUT", token: userToken, body: { pin: "1234" }, expected: 403,
  });
  await request("/admin-diagnostic/admin/pin", {
    method: "PUT", token: adminToken, body: { pin: "１２３４" }, expected: 400,
  });
  await request("/admin-diagnostic/admin/pin", {
    method: "PUT", token: adminToken, body: { pin: "123" }, expected: 400,
  });

  await request("/admin-diagnostic/admin/pin", {
    method: "PUT", token: adminToken, body: { pin: "0420" }, expected: 200,
  })
  const configuredSettings = await request("/admin-diagnostic/admin/settings", { token: adminToken });
  assert(configuredSettings.data.pinConfigured === true && configuredSettings.data.pinAvailable === true,
    "Admin settings did not report the configured PIN and available server secret.");;
  const publicSettings = await request("/admin-diagnostic/public-settings");
  assert(publicSettings.data.icon === null, "Unconfigured public icon should be null.");
  const successfulVerification = await request("/admin-diagnostic/verify-pin", {
    method: "POST", body: { pin: "0420" }, expected: 201,
  });
  assert(successfulVerification.data.success === true, "Correct PIN was not accepted.");
  assert(Object.keys(successfulVerification.data).sort().join(",") === "success",
    "Public PIN verification exposed fields beyond its boolean result.");
  await request("/auth/me", { expected: 401 });
  console.log("✓ Public PIN verification grants no authenticated session or API access.");

  const adminSession = await prisma.authSession.findFirst({
    where: { userId: adminId, revokedAt: null },
    orderBy: { createdAt: "desc" },
  });
  assert(adminSession, "Admin login did not create a persisted session.");
  await prisma.authSession.update({
    where: { id: adminSession.id },
    data: { expiresAt: new Date(Date.now() - 1_000) },
  });
  await request("/admin-diagnostic/admin/settings", { token: adminToken, expected: 401 });
  adminToken = await login(admin.username, adminPassword);
  assert((await request("/admin-diagnostic/verify-pin", {
    method: "POST", body: { pin: "0420" }, expected: 201,
  })).data.success === true, "PIN-only preview verification must not depend on an Admin login session.");

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const result = await request("/admin-diagnostic/verify-pin", {
      method: "POST", body: { pin: "9999" }, expected: 201,
    });
    assert(result.data.success === false, "Incorrect PIN unexpectedly succeeded.");
  }
  let config = await prisma.adminDiagnosticConfig.findUnique({ where: { id: configId } });
  assert(config.lockedUntil instanceof Date && config.lockedUntil.getTime() > Date.now(),
    "Five failures did not activate the 15-minute lockout.");
  assert(config.lockoutCycles === 1, "First lockout cycle was not recorded.");
  assert((await request("/admin-diagnostic/verify-pin", {
    method: "POST", body: { pin: "0420" }, expected: 201,
  })).data.success === false, "Correct PIN must remain blocked during the active lockout.");

  // Admin reset must work while locked and clear every timestamp, not merely the counter.
  await request("/admin-diagnostic/admin/pin", {
    method: "PUT", token: adminToken, body: { pin: "7319" }, expected: 200,
  });
  config = await prisma.adminDiagnosticConfig.findUnique({ where: { id: configId } });
  assert(config.failedAttempts === 0 && config.failedAttemptTimes.length === 0 &&
    config.windowStartedAt === null && config.lockedUntil === null && config.lockoutCycles === 0,
  "Admin PIN reset did not clear all lockout state.");
  assert((await request("/admin-diagnostic/verify-pin", {
    method: "POST", body: { pin: "7319" }, expected: 201,
  })).data.success === true, "PIN change while locked did not take effect.");

  // Old failures outside the rolling window must not contribute to a new lockout.
  const oldFailure = new Date(Date.now() - 16 * 60 * 1000);
  await prisma.adminDiagnosticConfig.update({
    where: { id: configId },
    data: {
      failedAttempts: 4,
      failedAttemptTimes: [oldFailure, oldFailure, oldFailure, oldFailure],
      windowStartedAt: oldFailure,
      lockedUntil: null,
      lockoutCycles: 0,
    },
  });
  await request("/admin-diagnostic/verify-pin", {
    method: "POST", body: { pin: "9999" }, expected: 201,
  });
  config = await prisma.adminDiagnosticConfig.findUnique({ where: { id: configId } });
  assert(config.failedAttempts === 1 && config.lockedUntil === null,
    "Expired failures were incorrectly included in the rolling 15-minute window.");

  // A correct PIN clears the active rolling history.
  await request("/admin-diagnostic/verify-pin", {
    method: "POST", body: { pin: "7319" }, expected: 201,
  });
  config = await prisma.adminDiagnosticConfig.findUnique({ where: { id: configId } });
  assert(config.failedAttempts === 0 && config.failedAttemptTimes.length === 0,
    "Successful verification did not clear failure history.");

  // A repeated lockout cycle escalates to one hour.
  await prisma.adminDiagnosticConfig.update({
    where: { id: configId },
    data: { failedAttempts: 0, failedAttemptTimes: [], windowStartedAt: null, lockedUntil: null, lockoutCycles: 1 },
  });
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await request("/admin-diagnostic/verify-pin", {
      method: "POST", body: { pin: "9999" }, expected: 201,
    });
  }
  config = await prisma.adminDiagnosticConfig.findUnique({ where: { id: configId } });
  assert(config.lockedUntil.getTime() - Date.now() > 59 * 60 * 1000,
    "Repeated lockout did not escalate to approximately one hour.");
  assert(config.lockoutCycles === 2, "Escalated lockout cycle was not recorded.");

  const events = await prisma.adminDiagnosticAudit.findMany({
    where: { adminUserId: adminId }, orderBy: { createdAt: "asc" },
  });
  const eventTypes = new Set(events.map(event => event.eventType));
  for (const expected of ["PIN_CONFIGURED", "PIN_CHANGED_OR_RESET", "PIN_VERIFICATION_SUCCEEDED", "PIN_VERIFICATION_FAILED", "PIN_LOCKOUT"]) {
    assert(eventTypes.has(expected), `Missing expected audit event: ${expected}`);
  }
  assert(events.every(event => !("pin" in event) && !("pinHash" in event)),
    "Audit records must not contain a PIN or verifier.");
  console.log("PostgreSQL-backed Admin Diagnostic E2E passed: ADMIN-only settings, strict ASCII PIN format, public boolean-only verification, no session grant, rolling failures, 15-minute lockout, reset while locked, reset-state cleanup, rolling-window expiry, success reset, one-hour escalation, and audit events.");
} catch (error) {
  console.error(error);
  console.error(serverLog);
  process.exitCode = 1;
} finally {
  child.kill("SIGTERM");
  await delay(300);
  if (adminId) {
    await prisma.adminDiagnosticAudit.deleteMany({ where: { adminUserId: adminId } });
    await prisma.adminDiagnosticConfig.deleteMany({ where: { id: configId } });
  }
  if (userId) {
    await prisma.user.deleteMany({ where: { id: userId } });
  }
  await prisma.$disconnect();
}
