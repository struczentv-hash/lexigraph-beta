import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { PrismaService } from "../dist/prisma/prisma.service.js";
import { PasswordHasher } from "../dist/auth/password-hasher.service.js";

const port = 3188;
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
async function login(username, password) {
  const data = await request("/auth/login", { method: "POST", body: { username, password } });
  assert(typeof data.accessToken === "string", `Login failed for ${username}.`);
  return data.accessToken;
}
async function semanticSnapshot(userId) {
  const [profiles, senses, meaningBonds, wordformBonds, clusters, memberships] = await Promise.all([
    prisma.wordProfile.findMany({ where: { userId }, orderBy: { id: "asc" } }),
    prisma.senseNode.findMany({ where: { wordProfile: { userId } }, orderBy: { id: "asc" } }),
    prisma.meaningBond.findMany({ where: { senseNodeA: { wordProfile: { userId } } }, orderBy: { id: "asc" } }),
    prisma.wordformBond.findMany({ where: { wordProfileA: { userId } }, orderBy: { id: "asc" } }),
    prisma.cluster.findMany({ where: { userId }, orderBy: { id: "asc" } }),
    prisma.clusterMembership.findMany({ where: { cluster: { userId } }, orderBy: { id: "asc" } }),
  ]);
  return JSON.stringify({ profiles, senses, meaningBonds, wordformBonds, clusters, memberships });
}

try {
  await prisma.$connect();
  await waitForServer();

  async function createTestUser(label, password) {
    const id = randomUUID();
    const username = `spatial-${label}-${randomUUID()}`;
    const workspaceId = randomUUID();
    const passwordHash = await passwordHasher.hash(password);
    await prisma.$transaction(async tx => {
      await tx.user.create({ data: { id, username, passwordHash, defaultWorkspaceId: workspaceId } });
      await tx.workspace.create({ data: { id: workspaceId, userId: id, name: "Default Workspace" } });
    });
    createdUserIds.push(id);
    return { id, username };
  }
  const userA = await createTestUser("a", "spatial-user-a-password");
  const userB = await createTestUser("b", "spatial-user-b-password");
  const tokenA = await login(userA.username, "spatial-user-a-password");
  const tokenB = await login(userB.username, "spatial-user-b-password");

  const workspaceA = await request("/workspaces", {
    method: "POST", token: tokenA, body: { name: "Spatial acceptance A" }, expected: 201,
  });
  const workspaceB = await request("/workspaces", {
    method: "POST", token: tokenA, body: { name: "Spatial acceptance B" }, expected: 201,
  });
  const workspaceCustom = await request("/workspaces", {
    method: "POST", token: tokenA, body: { name: "Spatial acceptance CUSTOM" }, expected: 201,
  });
  const workspaceForeign = await request("/workspaces", {
    method: "POST", token: tokenB, body: { name: "Spatial foreign" }, expected: 201,
  });

  const profiles = [];
  const senses = [];
  for (let index = 0; index < 4; index += 1) {
    const profile = await request("/word-profiles", {
      method: "POST", token: tokenA,
      body: { headword: `spatial-fixture-${index}-${randomUUID()}`, lexicalType: "WORD", cefrBand: "B1" },
      expected: 201,
    });
    profiles.push(profile);
    const senseCount = index < 2 ? 2 : 1;
    for (let senseIndex = 0; senseIndex < senseCount; senseIndex += 1) {
      const sense = await request("/sense-nodes", {
        method: "POST", token: tokenA,
        body: {
          wordProfileId: profile.id, partOfSpeech: "NOUN",
          vietnameseMeaning: `nghĩa spatial ${index}-${senseIndex}`,
          definition: `Spatial acceptance definition ${index}-${senseIndex}`,
        },
        expected: 201,
      });
      senses.push(sense);
    }
  }
  const foreignProfile = await request("/word-profiles", {
    method: "POST", token: tokenB,
    body: { headword: `spatial-foreign-${randomUUID()}`, lexicalType: "WORD" },
    expected: 201,
  });
  const foreignSense = await request("/sense-nodes", {
    method: "POST", token: tokenB,
    body: { wordProfileId: foreignProfile.id, partOfSpeech: "NOUN", vietnameseMeaning: "nghĩa ngoài" },
    expected: 201,
  });

  for (const workspace of [workspaceA, workspaceB, workspaceCustom]) {
    for (const profile of profiles) {
      await request(`/workspaces/${workspace.id}/word-profiles`, {
        method: "POST", token: tokenA, body: { wordProfileId: profile.id }, expected: 201,
      });
    }
  }
  await request(`/workspaces/${workspaceCustom.id}/word-profiles/${profiles[0].id}/senses`, {
    method: "PUT", token: tokenA, body: { senseNodeIds: [senses[0].id] }, expected: 200,
  });
  await request(`/workspaces/${workspaceCustom.id}/word-profiles/${profiles[1].id}/senses`, {
    method: "PUT", token: tokenA, body: { senseNodeIds: [] }, expected: 200,
  });

  const meaningBond = await request("/meaning-bonds", {
    method: "POST", token: tokenA,
    body: { senseNodeAId: senses[0].id, senseNodeBId: senses[2].id, type: "SIMILARITY", strength: 73, antonymMode: null },
    expected: 201,
  });
  const wordformBond = await request("/wordform-bonds", {
    method: "POST", token: tokenA,
    body: { wordProfileAId: profiles[0].id, wordProfileBId: profiles[1].id, level: 2, evidence: "Spatial acceptance fixture" },
    expected: 201,
  });
  const cluster = await request("/clusters", {
    method: "POST", token: tokenA,
    body: { name: "Spatial acceptance cluster", senseNodeIds: senses.slice(0, 4).map(item => item.id) },
    expected: 201,
  });

  const snapshotBefore = await semanticSnapshot(userA.id);
  const nodeA = { id: senses[0].id, x: 120, y: 240, isAnchor: true, revision: 1 };
  const nodeASecondSense = { id: senses[1].id, x: 180, y: 280, isAnchor: false, revision: 1 };
  const clusterA = { id: cluster.id, x: 360, y: 480, isAnchor: true, revision: 1 };
  await request(`/workspaces/${workspaceA.id}/layout`, {
    method: "PUT", token: tokenA, body: { nodes: [nodeA, nodeASecondSense], clusters: [clusterA] },
  });
  await request(`/workspaces/${workspaceB.id}/layout`, {
    method: "PUT", token: tokenA,
    body: {
      nodes: [{ ...nodeA, x: 920, y: 840, isAnchor: false }],
      clusters: [{ ...clusterA, x: 1120, y: 1240, isAnchor: false }],
    },
  });

  const layoutA = await request(`/workspaces/${workspaceA.id}/layout`, { token: tokenA });
  const layoutB = await request(`/workspaces/${workspaceB.id}/layout`, { token: tokenA });
  assert(layoutA.nodes.some(item => item.senseNodeId === senses[0].id && item.x === 120 && item.isAnchor),
    "Workspace A did not restore its Node position and anchor.");
  assert(layoutA.nodes.some(item => item.senseNodeId === senses[1].id && item.x === 180),
    "ALL Workspace projection did not retain positions for all senses in the WordProfile.");
  assert(layoutB.nodes.some(item => item.senseNodeId === senses[0].id && item.x === 920 && !item.isAnchor),
    "Workspace B did not retain an independent Node position.");
  assert(layoutA.clusters.some(item => item.clusterId === cluster.id && item.x === 360),
    "Workspace A did not restore its Cluster position.");
  assert(layoutB.clusters.some(item => item.clusterId === cluster.id && item.x === 1120),
    "Workspace B did not retain an independent Cluster position.");

  await request(`/workspaces/${workspaceA.id}/layout`, {
    method: "PUT", token: tokenA,
    body: { nodes: [{ ...nodeA, x: 180, revision: 2 }], clusters: [{ ...clusterA, x: 420, revision: 2 }] },
  });
  await request(`/workspaces/${workspaceA.id}/layout`, {
    method: "PUT", token: tokenA,
    body: { nodes: [{ ...nodeA, x: 5, revision: 1 }], clusters: [{ ...clusterA, x: 5, revision: 1 }] },
  });
  const afterStale = await request(`/workspaces/${workspaceA.id}/layout`, { token: tokenA });
  assert(afterStale.nodes.find(item => item.senseNodeId === senses[0].id)?.x === 180,
    "A stale Node revision overwrote the newer layout.");
  assert(afterStale.clusters.find(item => item.clusterId === cluster.id)?.x === 420,
    "A stale Cluster revision overwrote the newer layout.");

  const customLayout = await request(`/workspaces/${workspaceCustom.id}/layout`, { token: tokenA });
  assert(customLayout.nodes.every(item => item.senseNodeId !== senses[1].id && item.senseNodeId !== senses[2].id),
    "CUSTOM Workspace layout GET exposed excluded SenseNodes.");
  await request(`/workspaces/${workspaceCustom.id}/layout`, {
    method: "PUT", token: tokenA,
    body: { nodes: [{ id: senses[0].id, x: 40, y: 50, isAnchor: true, revision: 1 }], clusters: [{ id: cluster.id, x: 60, y: 70, isAnchor: false, revision: 1 }] },
  });
  const customAfterSave = await request(`/workspaces/${workspaceCustom.id}/layout`, { token: tokenA });
  assert(customAfterSave.nodes.length === 1 && customAfterSave.nodes[0].senseNodeId === senses[0].id,
    "CUSTOM Workspace did not persist only its explicitly selected SenseNode.");
  assert(customAfterSave.clusters.some(item => item.clusterId === cluster.id),
    "A Cluster with a visible member was not available in the CUSTOM Workspace.");
  await request(`/workspaces/${workspaceCustom.id}/layout`, {
    method: "PUT", token: tokenA,
    body: { nodes: [{ id: senses[1].id, x: 1, y: 2, isAnchor: false, revision: 1 }], clusters: [] },
    expected: 400,
  });
  await request(`/workspaces/${workspaceA.id}/layout`, { token: tokenB, expected: 404 });
  await request(`/workspaces/${workspaceA.id}/layout`, {
    method: "PUT", token: tokenB, body: { nodes: [nodeA], clusters: [clusterA] }, expected: 404,
  });
  await request(`/workspaces/${workspaceForeign.id}/layout`, {
    method: "PUT", token: tokenB,
    body: { nodes: [{ ...nodeA, id: foreignSense.id }], clusters: [] },
    expected: 400,
  });
  await request(`/workspaces/${workspaceA.id}/layout`, {
    method: "PUT", token: tokenA,
    body: { nodes: [{ ...nodeA, id: foreignSense.id }], clusters: [] },
    expected: 400,
  });
  await request(`/workspaces/${workspaceA.id}/layout`, {
    method: "PUT", token: tokenA,
    body: { nodes: [{ ...nodeA, x: 1_000_001 }], clusters: [] },
    expected: 400,
  });
  await request(`/workspaces/not-a-uuid/layout`, { token: tokenA, expected: 400 });
  await request(`/workspaces/${workspaceA.id}/layout`, {
    method: "PUT", token: tokenA,
    body: { nodes: [{ ...nodeA, revision: 0 }], clusters: [] },
    expected: 400,
  });

  // Workspace camera is independent from the spatial Node/Cluster layout API.
  const layoutPositionsBeforeCamera = JSON.stringify({
    nodes: await prisma.workspaceNodePosition.findMany({ where: { workspaceId: workspaceA.id }, orderBy: { id: "asc" } }),
    clusters: await prisma.workspaceClusterPosition.findMany({ where: { workspaceId: workspaceA.id }, orderBy: { id: "asc" } }),
  });
  const cameraDefaultA = await request(`/workspaces/${workspaceA.id}/camera`, { token: tokenA });
  assert(cameraDefaultA.x === 0 && cameraDefaultA.y === 0 && cameraDefaultA.scale === 1 && cameraDefaultA.revision === 0,
    "Workspace A without a saved camera did not return the canonical default.");
  await request(`/workspaces/${workspaceA.id}/camera`, { expected: 401 });
  await request(`/workspaces/${workspaceA.id}/camera`, { token: tokenB, expected: 404 });
  const cameraFirst = await request(`/workspaces/${workspaceA.id}/camera`, {
    method: "PUT", token: tokenA,
    body: { x: 120, y: -40, scale: 1.5, expectedRevision: 0 },
  });
  assert(cameraFirst.revision === 1 && cameraFirst.x === 120 && cameraFirst.y === -40,
    "Workspace A first camera write did not persist revision 1.");
  const cameraStale = await request(`/workspaces/${workspaceA.id}/camera`, {
    method: "PUT", token: tokenA, expected: 409,
    body: { x: 5, y: 5, scale: 1, expectedRevision: 0 },
  });
  assert(cameraStale.current?.revision === 1 && cameraStale.current?.x === 120,
    "Stale camera write did not return the authoritative current camera.");
  const cameraSecond = await request(`/workspaces/${workspaceA.id}/camera`, {
    method: "PUT", token: tokenA,
    body: { x: 140, y: -60, scale: 2, expectedRevision: 1 },
  });
  assert(cameraSecond.revision === 2 && cameraSecond.scale === 2,
    "Workspace A camera compare-and-swap did not increment revision.");
  await request(`/workspaces/${workspaceA.id}/camera`, {
    method: "PUT", token: tokenA, expected: 400,
    body: { x: 0, y: 0, scale: 3.1, expectedRevision: 2 },
  });
  await request(`/workspaces/${workspaceA.id}/camera`, {
    method: "PUT", token: tokenA, expected: 400,
    body: { x: 1_000_000_001, y: 0, scale: 1, expectedRevision: 2 },
  });
  const cameraDefaultB = await request(`/workspaces/${workspaceB.id}/camera`, { token: tokenA });
  assert(cameraDefaultB.revision === 0 && cameraDefaultB.x === 0,
    "Workspace B inherited Workspace A camera state.");
  const cameraB = await request(`/workspaces/${workspaceB.id}/camera`, {
    method: "PUT", token: tokenA,
    body: { x: -300, y: 250, scale: 0.75, expectedRevision: 0 },
  });
  assert(cameraB.revision === 1 && cameraB.x === -300,
    "Workspace B camera did not persist independently.");
  const cameraAAfterB = await request(`/workspaces/${workspaceA.id}/camera`, { token: tokenA });
  assert(cameraAAfterB.x === 140 && cameraAAfterB.y === -60 && cameraAAfterB.scale === 2,
    "Workspace B camera write changed Workspace A camera.");
  const cameraReset = await request(`/workspaces/${workspaceA.id}/camera`, {
    method: "PUT", token: tokenA,
    body: { x: 0, y: 0, scale: 1, expectedRevision: 2 },
  });
  assert(cameraReset.revision === 3 && cameraReset.x === 0 && cameraReset.y === 0 && cameraReset.scale === 1,
    "Full Reset did not persist the canonical camera state.");
  const layoutPositionsAfterCamera = JSON.stringify({
    nodes: await prisma.workspaceNodePosition.findMany({ where: { workspaceId: workspaceA.id }, orderBy: { id: "asc" } }),
    clusters: await prisma.workspaceClusterPosition.findMany({ where: { workspaceId: workspaceA.id }, orderBy: { id: "asc" } }),
  });
  assert(layoutPositionsBeforeCamera === layoutPositionsAfterCamera,
    "Camera operations mutated WorkspaceNodePosition or WorkspaceClusterPosition.");
  await request(`/workspaces/${workspaceA.id}/camera`, { token: tokenB, expected: 404 });
  console.log("✓ Workspace camera HTTP/PostgreSQL: default, authentication, ownership, revision CAS, validation, independent Workspace state, Full Reset, and spatial-layout isolation");

  const snapshotAfter = await semanticSnapshot(userA.id);
  assert(snapshotBefore === snapshotAfter,
    "Spatial layout GET/PUT mutated canonical lexical records, Bonds, Clusters, or ClusterMemberships.");
  console.log("✓ Spatial layout HTTP/PostgreSQL: independent Workspace layouts, anchors, CUSTOM filtering, owner isolation, foreign-ID rejection, stale revision protection, and canonical semantic non-mutation");

  const disposableWorkspace = await request("/workspaces", {
    method: "POST", token: tokenA, body: { name: "Spatial deletion cleanup" }, expected: 201,
  });
  await request(`/workspaces/${disposableWorkspace.id}/word-profiles`, {
    method: "POST", token: tokenA, body: { wordProfileId: profiles[0].id }, expected: 201,
  });
  await request(`/workspaces/${disposableWorkspace.id}/layout`, {
    method: "PUT", token: tokenA,
    body: { nodes: [nodeA], clusters: [clusterA] },
  });
  await request(`/workspaces/${disposableWorkspace.id}/camera`, {
    method: "PUT", token: tokenA,
    body: { x: 44, y: 55, scale: 1.1, expectedRevision: 0 },
  });
  await request(`/workspaces/${disposableWorkspace.id}`, { method: "DELETE", token: tokenA });
  const deletedWorkspacePositions = await prisma.workspaceNodePosition.count({ where: { workspaceId: disposableWorkspace.id } });
  const deletedWorkspaceClusters = await prisma.workspaceClusterPosition.count({ where: { workspaceId: disposableWorkspace.id } });
  const deletedWorkspaceCameras = await prisma.workspaceGraphCamera.count({ where: { workspaceId: disposableWorkspace.id } });
  assert(deletedWorkspacePositions === 0 && deletedWorkspaceClusters === 0 && deletedWorkspaceCameras === 0,
    "Deleting a Workspace did not cascade-delete its spatial layout and camera metadata.");

  const disposableProfile = await request("/word-profiles", {
    method: "POST", token: tokenA,
    body: { headword: `spatial-delete-node-${randomUUID()}`, lexicalType: "WORD" }, expected: 201,
  });
  const disposableSense = await request("/sense-nodes", {
    method: "POST", token: tokenA,
    body: { wordProfileId: disposableProfile.id, partOfSpeech: "NOUN", vietnameseMeaning: "cleanup fixture" },
    expected: 201,
  });
  await request(`/workspaces/${workspaceA.id}/word-profiles`, {
    method: "POST", token: tokenA, body: { wordProfileId: disposableProfile.id }, expected: 201,
  });
  await request(`/workspaces/${workspaceA.id}/layout`, {
    method: "PUT", token: tokenA,
    body: { nodes: [{ id: disposableSense.id, x: 22, y: 33, isAnchor: false, revision: 1 }], clusters: [] },
  });
  await request(`/word-profiles/${disposableProfile.id}`, { method: "DELETE", token: tokenA });
  assert(await prisma.workspaceNodePosition.count({ where: { senseNodeId: disposableSense.id } }) === 0,
    "Deleting a canonical Node did not cascade-delete its spatial position.");

  await request(`/workspaces/${workspaceA.id}/layout`, {
    method: "PUT", token: tokenA,
    body: { nodes: [], clusters: [{ ...clusterA, revision: 3 }] },
  });
  await request(`/clusters/${cluster.id}`, { method: "DELETE", token: tokenA });
  assert(await prisma.workspaceClusterPosition.count({ where: { clusterId: cluster.id } }) === 0,
    "Deleting a canonical Cluster did not cascade-delete its spatial position.");

  console.log("✓ Spatial layout cleanup: Workspace, canonical SenseNode and Cluster deletion cascade only layout metadata");
} catch (error) {
  console.error(error);
  console.error(serverLog);
  process.exitCode = 1;
} finally {
  child.kill("SIGTERM");
  await delay(300);
  if (createdUserIds.length) {
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
  }
  await prisma.$disconnect();
}
