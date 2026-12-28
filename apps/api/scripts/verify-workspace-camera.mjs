import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { PrismaService } from "../dist/prisma/prisma.service.js";
import { PasswordHasher } from "../dist/auth/password-hasher.service.js";

const port = 3191;
const baseUrl = `http://127.0.0.1:${port}/api`;
const prisma = new PrismaService();
const passwordHasher = new PasswordHasher();
const child = spawn(process.execPath, ["apps/api/dist/main.js"], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    PORT: String(port),
    JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET ?? "ci-only-test-secret-at-least-32-bytes-long",
    CORS_ALLOWED_ORIGINS: "https://lexigraph-beta.struczentv.workers.dev",
    GEMINI_ENABLED: "false",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
child.stdout.on("data", chunk => { serverLog += chunk.toString(); });
child.stderr.on("data", chunk => { serverLog += chunk.toString(); });
const createdUserIds = [];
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
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  assert(response.status === expected,
    `${method} ${path}: expected HTTP ${expected}, received ${response.status}; response=${text}`);
  return data;
}
async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`API process exited early.\n${serverLog}`);
    try { if ((await fetch(`${baseUrl}/health`)).ok) return; } catch { /* starting */ }
    await delay(500);
  }
  throw new Error(`API did not become ready.\n${serverLog}`);
}
async function createTestUser(label) {
  const id = randomUUID();
  const username = `camera-${label}-${randomUUID()}`;
  const workspaceId = randomUUID();
  const passwordHash = await passwordHasher.hash("camera-acceptance-password");
  await prisma.$transaction(async tx => {
    await tx.user.create({ data: { id, username, passwordHash, defaultWorkspaceId: workspaceId } });
    await tx.workspace.create({ data: { id: workspaceId, userId: id, name: "Default Workspace" } });
  });
  createdUserIds.push(id);
  return { id, username, workspaceId };
}
async function login(username) {
  const data = await request("/auth/login", {
    method: "POST", body: { username, password: "camera-acceptance-password" },
  });
  assert(typeof data.accessToken === "string", `Login failed for ${username}.`);
  return data.accessToken;
}

try {
  await prisma.$connect();
  await waitForServer();
  const userA = await createTestUser("a");
  const userB = await createTestUser("b");
  const tokenA = await login(userA.username);
  const tokenB = await login(userB.username);

  const defaultCamera = await request(`/workspaces/${userA.workspaceId}/camera`, { token: tokenA });
  assert(defaultCamera.x === 0 && defaultCamera.y === 0 && defaultCamera.scale === 1 && defaultCamera.revision === 0,
    "A Workspace without a saved camera did not return the canonical default.");
  await request(`/workspaces/${userA.workspaceId}/camera`, { expected: 401 });
  await request(`/workspaces/${userA.workspaceId}/camera`, { token: tokenB, expected: 404 });

  const spatialBefore = JSON.stringify({
    nodes: await prisma.workspaceNodePosition.findMany({ where: { workspaceId: userA.workspaceId }, orderBy: { id: "asc" } }),
    clusters: await prisma.workspaceClusterPosition.findMany({ where: { workspaceId: userA.workspaceId }, orderBy: { id: "asc" } }),
  });

  const first = await request(`/workspaces/${userA.workspaceId}/camera`, {
    method: "PUT", token: tokenA,
    body: { x: 120, y: -40, scale: 1.5, expectedRevision: 0 },
  });
  assert(first.revision === 1 && first.x === 120 && first.y === -40 && first.scale === 1.5,
    "The first camera write did not create revision 1.");
  const restored = await request(`/workspaces/${userA.workspaceId}/camera`, { token: tokenA });
  assert(restored.revision === 1 && restored.x === 120 && restored.y === -40,
    "GET did not restore the persisted Workspace camera.");

  const stale = await request(`/workspaces/${userA.workspaceId}/camera`, {
    method: "PUT", token: tokenA, expected: 409,
    body: { x: 5, y: 5, scale: 1, expectedRevision: 0 },
  });
  assert(stale.current?.revision === 1 && stale.current?.x === 120,
    "A stale camera write did not return authoritative current state.");
  const second = await request(`/workspaces/${userA.workspaceId}/camera`, {
    method: "PUT", token: tokenA,
    body: { x: 140, y: -60, scale: 2, expectedRevision: 1 },
  });
  assert(second.revision === 2 && second.scale === 2, "A valid compare-and-swap update did not increment revision.");
  await request(`/workspaces/${userA.workspaceId}/camera`, {
    method: "PUT", token: tokenA, expected: 400,
    body: { x: 0, y: 0, scale: 3.1, expectedRevision: 2 },
  });
  await request(`/workspaces/${userA.workspaceId}/camera`, {
    method: "PUT", token: tokenA, expected: 400,
    body: { x: 1_000_000_001, y: 0, scale: 1, expectedRevision: 2 },
  });

  const customWorkspace = await request("/workspaces", {
    method: "POST", token: tokenA, body: { name: "Camera isolation acceptance" }, expected: 201,
  });
  const customDefault = await request(`/workspaces/${customWorkspace.id}/camera`, { token: tokenA });
  assert(customDefault.revision === 0 && customDefault.x === 0,
    "A newly created Workspace inherited another Workspace camera.");
  await request(`/workspaces/${customWorkspace.id}/camera`, {
    method: "PUT", token: tokenA,
    body: { x: -300, y: 250, scale: 0.75, expectedRevision: 0 },
  });
  const primaryAfterCustomWrite = await request(`/workspaces/${userA.workspaceId}/camera`, { token: tokenA });
  assert(primaryAfterCustomWrite.x === 140 && primaryAfterCustomWrite.y === -60 && primaryAfterCustomWrite.scale === 2,
    "Writing a second Workspace camera changed the first Workspace camera.");
  await request(`/workspaces/${customWorkspace.id}`, { method: "DELETE", token: tokenA, expected: 200 });
  assert(await prisma.workspaceGraphCamera.count({ where: { workspaceId: customWorkspace.id } }) === 0,
    "Deleting a Workspace did not cascade to its camera record.");

  const reset = await request(`/workspaces/${userA.workspaceId}/camera`, {
    method: "PUT", token: tokenA,
    body: { x: 0, y: 0, scale: 1, expectedRevision: 2 },
  });
  assert(reset.revision === 3 && reset.x === 0 && reset.y === 0 && reset.scale === 1,
    "Full Reset did not persist the canonical camera state.");
  const spatialAfter = JSON.stringify({
    nodes: await prisma.workspaceNodePosition.findMany({ where: { workspaceId: userA.workspaceId }, orderBy: { id: "asc" } }),
    clusters: await prisma.workspaceClusterPosition.findMany({ where: { workspaceId: userA.workspaceId }, orderBy: { id: "asc" } }),
  });
  assert(spatialAfter === spatialBefore, "Camera writes mutated Node or Cluster spatial positions.");

  await request(`/workspaces/${userA.workspaceId}/camera`, { token: tokenB, expected: 404 });
  console.log("Workspace camera HTTP acceptance passed: default state, authentication, ownership isolation, persistence, CAS conflict/revision, bounds validation, per-Workspace independence, Full Reset, spatial-layout isolation, and cascade deletion.");
} finally {
  await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
  await prisma.$disconnect();
  child.kill("SIGTERM");
}
