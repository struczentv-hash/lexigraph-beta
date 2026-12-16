import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { PrismaService } from "../dist/prisma/prisma.service.js";

const port = 3187;
const baseUrl = `http://127.0.0.1:${port}/api`;
const prisma = new PrismaService();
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
child.stdout.on("data", (chunk) => { serverLog += chunk.toString(); });
child.stderr.on("data", (chunk) => { serverLog += chunk.toString(); });

const ids = { admin: null, userA: null, userB: null };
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
  return { status: response.status, data };
}
async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`API process exited early.
${serverLog}`);
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) return;
    } catch { /* API is still starting. */ }
    await delay(500);
  }
  throw new Error(`API did not become ready.
${serverLog}`);
}
async function login(username, password) {
  const { data } = await request("/auth/login", {
    method: "POST", body: { username, password }, expected: 200,
  });
  assert(typeof data.accessToken === "string" && typeof data.refreshToken === "string",
    `Login for ${username} did not return both tokens.`);
  return data;
}
async function expectUnauthorized(path, token, label) {
  await request(path, { token, expected: 401 });
  console.log(`✓ ${label}`);
}

try {
  await prisma.$connect();
  await waitForServer();

  const adminPassword = "ci-admin-password";
  const setup = await request("/auth/bootstrap-admin", {
    method: "POST",
    body: { username: `phase254-admin-${randomUUID()}`, password: adminPassword },
    expected: 201,
  });
  ids.admin = setup.data.id;
  const adminName = setup.data.username;
  assert(setup.data.role === "ADMIN", "Bootstrap did not create the sole ADMIN.");
  await request("/auth/bootstrap-admin", {
    method: "POST",
    body: { username: "second-admin", password: adminPassword },
    expected: 409,
  });
  const admin = await login(adminName, adminPassword);
  const adminToken = admin.accessToken;

  const createdA = await request("/users", {
    method: "POST", token: adminToken,
    body: { username: `phase254-a-${randomUUID()}`, password: "user-a-password" },
    expected: 201,
  });
  const createdB = await request("/users", {
    method: "POST", token: adminToken,
    body: { username: `phase254-b-${randomUUID()}`, password: "user-b-password" },
    expected: 201,
  });
  ids.userA = createdA.data.id;
  ids.userB = createdB.data.id;
  assert(createdA.data.role === "USER" && createdB.data.role === "USER",
    "ADMIN-created accounts must always have USER role.");

  const userA = await login(createdA.data.username, "user-a-password");
  const userB = await login(createdB.data.username, "user-b-password");
  const tokenA = userA.accessToken;
  const tokenB = userB.accessToken;

  await request("/auth/me", { expected: 401 });
  await request("/users", { token: tokenA, expected: 403 });
  await request("/users", {
    method: "POST", token: tokenA,
    body: { username: "forged-admin", password: "password-123", role: "ADMIN" },
    expected: 403,
  });
  await request("/users", {
    method: "POST", token: adminToken,
    body: { username: "forged-admin", password: "password-123", role: "ADMIN" },
    expected: 400,
  });
  const userList = await request("/users", { token: adminToken });
  assert(userList.data.items.some((item) => item.id === ids.userA) &&
    userList.data.items.some((item) => item.id === ids.userB),
  "ADMIN user listing omitted created USER accounts.");

  const profileA = (await request("/word-profiles", {
    method: "POST", token: tokenA,
    body: { headword: "isolation-alpha", lexicalType: "WORD", cefrBand: "B1" },
    expected: 201,
  })).data;
  await request("/word-profiles", {
    method: "POST", token: tokenA,
    body: { userId: ids.userB, headword: "spoofed-owner", lexicalType: "WORD" },
    expected: 400,
  });
  const profileB = (await request("/word-profiles", {
    method: "POST", token: tokenB,
    body: { headword: "isolation-beta", lexicalType: "WORD" },
    expected: 201,
  })).data;
  await request(`/word-profiles/${profileA.id}`, { token: tokenB, expected: 403 });
  await request(`/word-profiles/${profileA.id}`, {
    method: "PATCH", token: tokenB, body: { headword: "hijacked" }, expected: 403,
  });
  await request(`/word-profiles/${profileA.id}`, { method: "DELETE", token: tokenB, expected: 403 });
  await request(`/word-profiles?userId=${ids.userA}`, { token: tokenB, expected: 403 });
  const listA = await request("/word-profiles", { token: tokenA });
  const listB = await request("/word-profiles", { token: tokenB });
  assert(listA.data.some((item) => item.id === profileA.id), "USER A cannot see own WordProfile.");
  assert(!listA.data.some((item) => item.id === profileB.id), "USER A can see USER B's WordProfile.");
  assert(listB.data.some((item) => item.id === profileB.id) &&
    !listB.data.some((item) => item.id === profileA.id),
  "USER B WordProfile list is not isolated.");
  const adminProfiles = await request("/word-profiles", { token: adminToken });
  assert(adminProfiles.data.some((item) => item.id === profileA.id) &&
    adminProfiles.data.some((item) => item.id === profileB.id),
  "ADMIN cannot inspect both users' WordProfiles.");

  const sensesA = [];
  const profilesA = [];
  for (let index = 0; index < 4; index += 1) {
    const profile = index === 0 ? profileA : (await request("/word-profiles", {
      method: "POST", token: tokenA,
      body: { headword: `isolation-alpha-${index}`, lexicalType: "WORD" },
      expected: 201,
    })).data;
    profilesA.push(profile);
    const sense = (await request("/sense-nodes", {
      method: "POST", token: tokenA,
      body: { wordProfileId: profile.id, partOfSpeech: "NOUN", vietnameseMeaning: `nghĩa ${index}` },
      expected: 201,
    })).data;
    sensesA.push(sense);
  }
  const senseB = (await request("/sense-nodes", {
    method: "POST", token: tokenB,
    body: { wordProfileId: profileB.id, partOfSpeech: "NOUN", vietnameseMeaning: "nghĩa B" },
    expected: 201,
  })).data;
  const exampleA = (await request(`/sense-nodes/${sensesA[0].id}/examples`, {
    method: "POST", token: tokenA,
    body: { sentence: "A private example." }, expected: 201,
  })).data;
  await request(`/sense-nodes/${sensesA[0].id}`, { token: tokenB, expected: 403 });
  await request(`/sense-nodes/${sensesA[0].id}/examples`, { token: tokenB, expected: 403 });
  await request(`/sense-examples/${exampleA.id}`, {
    method: "PATCH", token: tokenB, body: { sentence: "tampered" }, expected: 403,
  });
  await request(`/sense-examples/${exampleA.id}`, { method: "DELETE", token: tokenB, expected: 403 });
  await request("/sense-nodes", {
    method: "POST", token: tokenB,
    body: { wordProfileId: profileA.id, partOfSpeech: "NOUN", vietnameseMeaning: "forged" },
    expected: 403,
  });

  const wordformBond = (await request("/wordform-bonds", {
    method: "POST", token: tokenA,
    body: { wordProfileAId: profilesA[0].id, wordProfileBId: profilesA[1].id, level: 2, evidence: "CI ownership check" },
    expected: 201,
  })).data;
  await request(`/wordform-bonds/${wordformBond.id}`, { token: tokenB, expected: 403 });
  await request(`/wordform-bonds/${wordformBond.id}`, { method: "PATCH", token: tokenB, body: { level: 3 }, expected: 403 });
  await request(`/wordform-bonds/${wordformBond.id}`, { method: "DELETE", token: tokenB, expected: 403 });
  await request("/wordform-bonds", {
    method: "POST", token: tokenA,
    body: { wordProfileAId: profileA.id, wordProfileBId: profileB.id, level: 2, evidence: "cross-owner" },
    expected: 403,
  });
  const meaningBond = (await request("/meaning-bonds", {
    method: "POST", token: tokenA,
    body: { senseNodeAId: sensesA[0].id, senseNodeBId: sensesA[1].id, type: "SIMILARITY", strength: 65, antonymMode: null },
    expected: 201,
  })).data;
  await request(`/meaning-bonds/${meaningBond.id}`, { token: tokenB, expected: 403 });
  await request(`/meaning-bonds/${meaningBond.id}`, { method: "PATCH", token: tokenB, body: { strength: 70 }, expected: 403 });
  await request(`/meaning-bonds/${meaningBond.id}`, { method: "DELETE", token: tokenB, expected: 403 });
  const adminWordforms = await request("/wordform-bonds", { token: adminToken });
  assert(adminWordforms.data.some((item) => item.id === wordformBond.id), "ADMIN cannot inspect WordformBonds.");
  const adminMeanings = await request("/meaning-bonds", { token: adminToken });
  assert(adminMeanings.data.some((item) => item.id === meaningBond.id), "ADMIN cannot inspect MeaningBonds.");

  const cluster = (await request("/clusters", {
    method: "POST", token: tokenA,
    body: { name: "A private cluster", senseNodeIds: sensesA.map((sense) => sense.id) },
    expected: 201,
  })).data;
  await request(`/clusters/${cluster.id}`, { token: tokenB, expected: 403 });
  await request(`/clusters/${cluster.id}/memberships`, { token: tokenB, expected: 403 });
  await request(`/clusters/${cluster.id}/memberships`, {
    method: "POST", token: tokenA, body: { senseNodeId: senseB.id }, expected: 400,
  });
  const userClusters = await request("/clusters", { token: tokenB });
  assert(!userClusters.data.some((item) => item.id === cluster.id),
    "USER B can see USER A's Cluster.");
  const adminClusters = await request("/clusters", { token: adminToken });
  assert(adminClusters.data.some((item) => item.id === cluster.id),
    "ADMIN cannot inspect USER A's Cluster.");

  await request(`/sense-nodes/${sensesA[0].id}`, {
    method: "PATCH", token: tokenA, body: { context: "history update verification" }, expected: 200,
  });
  await request(`/sense-examples/${exampleA.id}`, {
    method: "PATCH", token: tokenA, body: { sentence: "Updated private example." }, expected: 200,
  });
  const deleteTarget = (await request("/word-profiles", {
    method: "POST", token: tokenA,
    body: { headword: "history-delete-target", lexicalType: "WORD" }, expected: 201,
  })).data;
  await request(`/word-profiles/${deleteTarget.id}`, { method: "DELETE", token: tokenA, expected: 200 });

  const historyA = await request("/change-history?limit=100", { token: tokenA });
  const historyB = await request("/change-history?limit=100", { token: tokenB });
  assert(historyA.data.items.some((item) => item.entityType === "WORD_PROFILE" && item.entityId === profileA.id && item.action === "CREATED"),
    "USER A history omitted the created WordProfile.");
  assert(historyA.data.items.some((item) => item.entityType === "SENSE_NODE" && item.entityId === sensesA[0].id && item.action === "UPDATED"),
    "USER A history omitted the updated SenseNode.");
  assert(historyA.data.items.some((item) => item.entityType === "SENSE_EXAMPLE" && item.entityId === exampleA.id && item.action === "UPDATED"),
    "USER A history omitted the updated SenseExample.");
  assert(historyA.data.items.some((item) => item.entityType === "WORDFORM_BOND" && item.entityId === wordformBond.id && item.action === "CREATED"),
    "USER A history omitted the created WordformBond.");
  assert(historyA.data.items.some((item) => item.entityType === "MEANING_BOND" && item.entityId === meaningBond.id && item.action === "CREATED"),
    "USER A history omitted the created MeaningBond.");
  assert(historyA.data.items.some((item) => item.entityType === "CLUSTER" && item.entityId === cluster.id && item.action === "CREATED"),
    "USER A history omitted the created Cluster.");
  assert(historyA.data.items.some((item) => item.entityType === "CLUSTER_MEMBERSHIP" && item.action === "CREATED"),
    "USER A history omitted initial Cluster membership events.");
  assert(historyA.data.items.some((item) => item.entityType === "WORD_PROFILE" && item.entityId === deleteTarget.id && item.action === "DELETED" && item.beforeData?.headword === "history-delete-target"),
    "Deleted WordProfile history did not retain its pre-delete snapshot.");
  assert(!historyA.data.items.some((item) => item.entityId === profileB.id || item.entityId === senseB.id),
    "USER A change history exposed USER B records.");
  assert(historyB.data.items.some((item) => item.entityType === "WORD_PROFILE" && item.entityId === profileB.id),
    "USER B history omitted its own WordProfile.");
  await request(`/change-history?userId=${ids.userB}`, { token: tokenA, expected: 403 });
  const adminHistory = await request("/change-history?limit=100", { token: adminToken });
  assert(adminHistory.data.items.some((item) => item.userId === ids.userA) &&
    adminHistory.data.items.some((item) => item.userId === ids.userB),
  "ADMIN history view did not include both USER accounts.");
  const firstHistoryPage = await request("/change-history?limit=1", { token: tokenA });
  assert(firstHistoryPage.data.items.length === 1 && firstHistoryPage.data.nextCursor,
    "Change history did not return a next cursor for a multi-record account.");
  const secondHistoryPage = await request(`/change-history?limit=1&cursor=${firstHistoryPage.data.nextCursor}`, { token: tokenA });
  assert(secondHistoryPage.data.items.length === 1 && secondHistoryPage.data.items[0].id !== firstHistoryPage.data.items[0].id,
    "Change history cursor pagination repeated or omitted the next record.");
  console.log("✓ ChangeHistory API: owner isolation, ADMIN visibility, deletion snapshots, and cursor pagination");

  const jobA = (await request("/ai-jobs", {
    method: "POST", token: tokenA,
    body: { jobType: "ANALYZE_IMPORT", idempotencyKey: randomUUID(), payload: { incomingItems: [] } },
    expected: 201,
  })).data;
  const jobB = (await request("/ai-jobs", {
    method: "POST", token: tokenB,
    body: { jobType: "ANALYZE_IMPORT", idempotencyKey: randomUUID(), payload: { incomingItems: [] } },
    expected: 201,
  })).data;
  await request(`/ai-jobs/${jobA.id}`, { token: tokenB, expected: 403 });
  await request(`/ai-jobs?userId=${ids.userA}`, { token: tokenB, expected: 403 });
  const jobsA = await request("/ai-jobs", { token: tokenA });
  const jobsB = await request("/ai-jobs", { token: tokenB });
  assert(jobsA.data.some((item) => item.id === jobA.id) &&
    !jobsA.data.some((item) => item.id === jobB.id),
  "AIJob list for USER A is not isolated.");
  assert(jobsB.data.some((item) => item.id === jobB.id) &&
    !jobsB.data.some((item) => item.id === jobA.id),
  "AIJob list for USER B is not isolated.");

  const proposalA = await prisma.aIProposal.create({
    data: { userId: ids.userA, type: "CI_OWNERSHIP", payload: { marker: "user-a" } },
  });
  const proposalB = await prisma.aIProposal.create({
    data: { userId: ids.userB, type: "CI_OWNERSHIP", payload: { marker: "user-b" } },
  });
  await request(`/ai-proposals/${proposalA.id}`, { token: tokenB, expected: 404 });
  const proposalsB = await request("/ai-proposals", { token: tokenB });
  assert(!proposalsB.data.some((item) => item.id === proposalA.id) &&
    proposalsB.data.some((item) => item.id === proposalB.id),
  "AIProposal list for USER B is not isolated.");
  const adminProposals = await request("/ai-proposals", { token: adminToken });
  assert(adminProposals.data.some((item) => item.id === proposalA.id) &&
    adminProposals.data.some((item) => item.id === proposalB.id),
  "ADMIN cannot inspect AIProposals across users.");
  await request(`/ai-proposals/${proposalA.id}`, { token: adminToken });

  await request(`/users/${ids.admin}/password`, {
    method: "PATCH", token: adminToken,
    body: { newPassword: "cannot-reset-admin" }, expected: 403,
  });

  await request(`/users/${ids.userB}/password`, {
    method: "PATCH", token: adminToken,
    body: { newPassword: "user-b-reset-password" }, expected: 200,
  });
  await expectUnauthorized("/auth/me", tokenB, "ADMIN password reset revokes the target user's existing session");
  const resetLogin = await login(createdB.data.username, "user-b-reset-password");
  await request("/auth/me", { token: resetLogin.accessToken, expected: 200 });

  await request("/auth/me", { token: tokenA, expected: 200 });
  await request("/auth/me/password", {
    method: "PATCH", token: tokenA,
    body: { currentPassword: "user-a-password", newPassword: "user-a-changed-password" },
    expected: 200,
  });
  await expectUnauthorized("/auth/me", tokenA, "own-password change revokes the current user's sessions");
  const changedLogin = await login(createdA.data.username, "user-a-changed-password");
  await request("/auth/me", { token: changedLogin.accessToken, expected: 200 });

  // ADMIN cannot enter the USER deletion lifecycle.
  await request("/account-lifecycle/me/deletion", { method: "POST", token: adminToken, expected: 403 });

  // USER A requests deletion; login, refresh, and existing access are revoked immediately.
  const deletionA = await request("/account-lifecycle/me/deletion", {
    method: "POST", token: changedLogin.accessToken, expected: 201,
  });
  assert(deletionA.data.success && deletionA.data.sessionsRevoked, "USER deletion request did not revoke sessions.");
  const userAAfterRequest = await prisma.user.findUnique({ where: { id: ids.userA } });
  assert(userAAfterRequest?.deletionRequestedAt && userAAfterRequest.deletionScheduledAt,
    "USER deletion request did not persist its retention timestamps.");
  assert(userAAfterRequest.deletionScheduledAt.getTime() - userAAfterRequest.deletionRequestedAt.getTime() === 7 * 24 * 60 * 60 * 1000,
    "USER deletion retention is not exactly seven days.");
  await expectUnauthorized("/auth/me", changedLogin.accessToken, "account deletion immediately blocks existing access tokens");
  await request("/auth/login", {
    method: "POST", body: { username: createdA.data.username, password: "user-a-changed-password" }, expected: 401,
  });
  await request("/auth/refresh", {
    method: "POST", body: { refreshToken: changedLogin.refreshToken }, expected: 401,
  });
  await request("/users", {
    method: "POST", token: adminToken,
    body: { username: createdA.data.username, password: "reused-too-early" }, expected: 409,
  });

  // ADMIN creates a recovery request; rejection resumes the original deadline.
  const recoveryA = await request(`/account-lifecycle/admin/users/${ids.userA}/recovery-requests`, {
    method: "POST", token: adminToken, body: { reason: "CI test: recovery rejection path." }, expected: 201,
  });
  assert(typeof recoveryA.data.id === "string", "ADMIN recovery request did not return its audit ID.");
  const pendingA = await request("/account-lifecycle/admin/recovery-requests", { token: adminToken });
  assert(pendingA.data.some((item) => item.id === recoveryA.data.id && item.username === createdA.data.username),
    "ADMIN pending recovery list omitted USER A's request.");
  await request("/account-lifecycle/admin/recovery-requests", { token: resetLogin.accessToken, expected: 403 });
  const recoveryAExpiresAt = new Date(recoveryA.data.expiresAt);
  assert(recoveryAExpiresAt.getTime() === userAAfterRequest.deletionScheduledAt.getTime() + 7 * 24 * 60 * 60 * 1000,
    "Pending recovery request did not pause purge for seven days after the original deadline.");
  await request(`/account-lifecycle/admin/recovery-requests/${recoveryA.data.id}/reject`, {
    method: "POST", token: adminToken, expected: 201,
  });
  const userAAfterReject = await prisma.user.findUnique({ where: { id: ids.userA } });
  assert(userAAfterReject?.deletionRequestedAt && !userAAfterReject.deletionPausedUntil &&
    userAAfterReject.deletionScheduledAt.getTime() === userAAfterRequest.deletionScheduledAt.getTime(),
  "Recovery rejection did not resume the original deletion schedule.");
  const auditA = await prisma.accountRecoveryRequest.findUnique({ where: { id: recoveryA.data.id } });
  assert(auditA?.status === "REJECTED" && auditA.decidedByAdminId === ids.admin,
    "Recovery rejection audit did not preserve ADMIN actor and decision.");

  // USER B follows the approval path; old sessions stay revoked and fresh login is required.
  const deletionB = await request("/account-lifecycle/me/deletion", {
    method: "POST", token: resetLogin.accessToken, expected: 201,
  });
  assert(deletionB.data.success, "USER B deletion request failed.");
  await expectUnauthorized("/auth/me", resetLogin.accessToken, "USER B session is revoked during deletion request");
  await request("/auth/refresh", {
    method: "POST", body: { refreshToken: resetLogin.refreshToken }, expected: 401,
  });
  const recoveryB = await request(`/account-lifecycle/admin/users/${ids.userB}/recovery-requests`, {
    method: "POST", token: adminToken, body: { reason: "CI test: recovery approval path." }, expected: 201,
  });
  const pendingB = await request("/account-lifecycle/admin/recovery-requests", { token: adminToken });
  assert(pendingB.data.some((item) => item.id === recoveryB.data.id), "ADMIN pending recovery list omitted USER B's request.");
  await request(`/account-lifecycle/admin/recovery-requests/${recoveryB.data.id}/approve`, {
    method: "POST", token: adminToken, expected: 201,
  });
  const userBAfterApproval = await prisma.user.findUnique({ where: { id: ids.userB } });
  assert(userBAfterApproval && !userBAfterApproval.deletionRequestedAt && !userBAfterApproval.deletionScheduledAt,
    "Approved recovery did not restore the account lifecycle state.");
  const auditB = await prisma.accountRecoveryRequest.findUnique({ where: { id: recoveryB.data.id } });
  assert(auditB?.status === "APPROVED" && auditB.decidedByAdminId === ids.admin,
    "Recovery approval audit did not preserve ADMIN actor and decision.");
  const restoredLogin = await login(createdB.data.username, "user-b-reset-password");
  await request("/auth/me", { token: restoredLogin.accessToken, expected: 200 });
  await request("/account-lifecycle/admin/recovery-requests", { token: restoredLogin.accessToken, expected: 403 });
  await request(`/account-lifecycle/admin/users/${ids.userA}/recovery-requests`, {
    method: "POST", token: restoredLogin.accessToken, body: { reason: "forbidden" }, expected: 403,
  });
  await expectUnauthorized("/auth/me", resetLogin.accessToken, "approved recovery does not revive pre-deletion sessions");

  await request("/auth/logout", {
    method: "POST", body: { refreshToken: restoredLogin.refreshToken }, expected: 200,
  });
  await expectUnauthorized("/auth/me", restoredLogin.accessToken, "logout revokes the restored user's new session");

  console.log("PostgreSQL-backed HTTP E2E passed: account isolation, ADMIN protection, seven-day deletion retention, immediate session/login/refresh revocation, username reservation, ADMIN recovery listing/creation, pause, rejection/resume, approval, audit retention, restored sign-in, and logout.");
} catch (error) {
  console.error(error);
  console.error(serverLog);
  process.exitCode = 1;
} finally {
  child.kill("SIGTERM");
  await delay(300);
  if (ids.userA || ids.userB) {
    await prisma.accountRecoveryRequest.deleteMany({ where: { userId: { in: [ids.userA, ids.userB].filter(Boolean) } } });
    await prisma.user.deleteMany({ where: { id: { in: [ids.userA, ids.userB].filter(Boolean) } } });
  }
  await prisma.$disconnect();
}
