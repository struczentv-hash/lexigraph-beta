import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { PrismaService } from "../dist/prisma/prisma.service.js";
import { PasswordHasher } from "../dist/auth/password-hasher.service.js";

const port = 3189;
const baseUrl = `http://127.0.0.1:${port}/api`;
const prisma = new PrismaService();
const child = spawn(process.execPath, ["apps/api/dist/main.js"], {
  cwd: process.cwd(),
  env: { ...process.env, PORT: String(port), JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET ?? "ci-only-test-secret-at-least-32-bytes-long", GEMINI_ENABLED: "false" },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
child.stdout.on("data", chunk => { serverLog += chunk.toString(); });
child.stderr.on("data", chunk => { serverLog += chunk.toString(); });
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const createdPageIds = [];
let userId = null;
let adminId = null;
let originalAdminHash = null;

async function request(path, { method = "GET", token, body, expected = 200 } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const raw = await response.text();
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  assert(response.status === expected, `${method} ${path}: expected HTTP ${expected}, received ${response.status}; response=${raw}`);
  return data;
}
async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`API exited early.\n${serverLog}`);
    try { if ((await fetch(`${baseUrl}/health`)).ok) return; } catch {}
    await delay(500);
  }
  throw new Error(`API did not become ready.\n${serverLog}`);
}
async function login(username, password) {
  return request("/auth/login", { method: "POST", body: { username, password } });
}

try {
  await prisma.$connect();
  await waitForServer();

  // Earlier PostgreSQL HTTP acceptance scripts provision the sole ADMIN. Reuse it
  // and restore its original hash at cleanup; never attempt to create a second ADMIN.
  const adminRecord = await prisma.user.findFirst({ where: { role: "ADMIN" }, select: { id: true, username: true, passwordHash: true } });
  assert(adminRecord, "The isolated CI database must contain its single ADMIN before Building acceptance.");
  adminId = adminRecord.id;
  originalAdminHash = adminRecord.passwordHash;
  const adminPassword = "phase4-admin-password";
  const passwordHasher = new PasswordHasher();
  await prisma.user.update({ where: { id: adminId }, data: { passwordHash: await passwordHasher.hash(adminPassword) } });
  const admin = await login(adminRecord.username, adminPassword);

  const userPassword = "phase4-user-password";
  const user = await request("/users", {
    method: "POST", token: admin.accessToken,
    body: { username: `phase4-user-${randomUUID()}`, password: userPassword }, expected: 201,
  });
  userId = user.id;
  assert(user.role === "USER", "ADMIN-created account must have USER role.");
  const regularUser = await login(user.username, userPassword);

  await request("/building/pages", { token: regularUser.accessToken, expected: 403 });
  await request("/building/pages", { method: "POST", token: regularUser.accessToken, body: { title: "Unauthorized Draft" }, expected: 403 });
  console.log("✓ Building ADMIN/USER endpoint authorization");

  const targetPage = await request("/building/pages", {
    method: "POST", token: admin.accessToken,
    body: { title: `Phase 4 target ${randomUUID().slice(0, 8)}` }, expected: 201,
  });
  createdPageIds.push(targetPage.id);
  await request(`/building/pages/${targetPage.id}`, {
    method: "PATCH", token: admin.accessToken,
    body: { title: targetPage.title, exposure: "PAGE_LINK" }, expected: 200,
  });
  await request(`/building/pages/${targetPage.id}/publish`, {
    method: "POST", token: admin.accessToken, body: { expectedRevision: targetPage.draft.revision }, expected: 201,
  });

  const created = await request("/building/pages", {
    method: "POST", token: admin.accessToken,
    body: { title: `Phase 4 acceptance ${randomUUID().slice(0, 8)}` }, expected: 201,
  });
  createdPageIds.push(created.id);
  assert(created.draft?.revision === 1, "Create Page must provision Draft revision 1.");

  const content = {
    schemaVersion: 1,
    root: {
      id: "root", type: "Section", props: { background: "#FFFFFF" },
      children: [{
        id: "phase4-button", type: "Button", props: { text: "Published snapshot", offsetX: 12 },
        action: { id: "A001", input: { slug: targetPage.slug } },
        bindings: [{ property: "text", bindingId: "D001" }],
        stateConfig: { builtIn: { Normal: { color: "#172238" } } },
        responsiveProps: { tablet: { offsetX: 20 }, mobile: { offsetX: 4 } },
        children: [],
      }, {
        id: "phase4-page-link", type: "Link", props: { text: "Published target", targetSlug: targetPage.slug },
        children: [],
      }],
    },
  };

  // The Action target is a real published test Page, so the complete metadata snapshot
  // passes the same reference validation used by the production Draft save path.
  const saved = await request(`/building/pages/${created.id}/draft`, {
    method: "PUT", token: admin.accessToken,
    body: { expectedRevision: created.draft.revision, content }, expected: 200,
  });
  assert(saved.revision === 2, "Draft save must advance the revision.");
  const reopened = await request(`/building/pages/${created.id}`, { token: admin.accessToken });
  assert(isDeepStrictEqual(reopened.draft.content, content), "Save/reopen must preserve the complete Draft tree, Action, Data Binding, State and responsive values.");
  console.log("✓ Building Draft create/save/reopen full metadata round-trip");

  const editResolution = await request(`/building/pages/${created.id}/edit-mode`, { token: admin.accessToken });
  assert(editResolution.pageId === created.id && editResolution.draftId === reopened.draft.id && editResolution.revision === 2,
    "Edit Mode resolver must return the exact Page and its existing Draft identity/revision.");
  await request(`/building/pages/${created.id}/edit-mode`, { token: regularUser.accessToken, expected: 403 });
  await request(`/building/pages/${created.id}/edit-mode`, { expected: 401 });
  console.log("✓ Existing Page Edit Mode requires ADMIN and resolves the exact Draft");

  const noDraftPage = await request("/building/pages", {
    method: "POST", token: admin.accessToken,
    body: { title: `Phase 6 no Draft ${randomUUID().slice(0, 8)}` }, expected: 201,
  });
  createdPageIds.push(noDraftPage.id);
  await prisma.buildingPageDraft.delete({ where: { pageId: noDraftPage.id } });
  await request(`/building/pages/${noDraftPage.id}/edit-mode`, { token: admin.accessToken, expected: 400 });
  const noDraftAfter = await prisma.buildingPage.findUnique({ where: { id: noDraftPage.id }, include: { draft: true } });
  assert(noDraftAfter?.draft === null, "Edit Mode eligibility must not implicitly create a missing Draft.");
  console.log("✓ Existing Page Edit Mode blocks missing Drafts without creating data");

  const invalidReferencePage = await request("/building/pages", {
    method: "POST", token: admin.accessToken,
    body: { title: `Phase 6 invalid reference ${randomUUID().slice(0, 8)}` }, expected: 201,
  });
  createdPageIds.push(invalidReferencePage.id);
  const invalidReferenceContent = {
    schemaVersion: 1,
    root: { id: "root", type: "Section", props: {}, children: [
      { id: "bad-link", type: "Link", props: { text: "Unavailable", targetSlug: "not-a-published-page" }, children: [] },
    ] },
  };
  await request(`/building/pages/${invalidReferencePage.id}/draft`, {
    method: "PUT", token: admin.accessToken,
    body: { expectedRevision: invalidReferencePage.draft.revision, content: invalidReferenceContent }, expected: 200,
  });
  await request(`/building/pages/${invalidReferencePage.id}/edit-mode`, { token: admin.accessToken, expected: 400 });
  const invalidReferenceAfter = await request(`/building/pages/${invalidReferencePage.id}`, { token: admin.accessToken });
  assert(isDeepStrictEqual(invalidReferenceAfter.draft.content, invalidReferenceContent),
    "Blocked Edit Mode resolution must not rewrite an unsupported Page reference.");
  console.log("✓ Existing Page Edit Mode blocks unresolved Page Links without mutating the Draft");

  await request(`/building/pages/${created.id}/draft`, {
    method: "PUT", token: admin.accessToken,
    body: { expectedRevision: 1, content }, expected: 409,
  });
  const afterConflict = await request(`/building/pages/${created.id}`, { token: admin.accessToken });
  assert(afterConflict.draft.revision === 2 && isDeepStrictEqual(afterConflict.draft.content, content),
    "Stale revision conflict must preserve the latest server Draft.");
  console.log("✓ Building stale revision conflict preserves server Draft");

  // Verify Published isolation using a valid publishable snapshot, then change only Draft.
  const publishable = { schemaVersion: 1, root: { id: "root", type: "Section", props: {}, children: [{ id: "published-text", type: "Text", props: { text: "Published v1" }, children: [] }] } };
  const publishSave = await request(`/building/pages/${created.id}/draft`, {
    method: "PUT", token: admin.accessToken,
    body: { expectedRevision: 2, content: publishable }, expected: 200,
  });
  const published = await request(`/building/pages/${created.id}/publish`, {
    method: "POST", token: admin.accessToken,
    body: { expectedRevision: publishSave.revision }, expected: 201,
  });
  const publishedBefore = await prisma.buildingPublishedVersion.findUnique({
    where: { pageId_versionNumber: { pageId: created.id, versionNumber: published.activeVersionNumber } },
    select: { content: true, contentHash: true },
  });
  assert(publishedBefore?.content?.root?.children?.[0]?.props?.text === "Published v1", "Publish must create the expected immutable snapshot.");

  const draftOnly = { ...publishable, root: { ...publishable.root, children: [{ ...publishable.root.children[0], props: { text: "Draft-only update" } }] } };
  await request(`/building/pages/${created.id}/draft`, {
    method: "PUT", token: admin.accessToken,
    body: { expectedRevision: publishSave.revision, content: draftOnly }, expected: 200,
  });
  const publishedAfter = await prisma.buildingPublishedVersion.findUnique({
    where: { pageId_versionNumber: { pageId: created.id, versionNumber: published.activeVersionNumber } },
    select: { content: true, contentHash: true },
  });
  assert(JSON.stringify(publishedAfter?.content) === JSON.stringify(publishedBefore.content) &&
    publishedAfter?.contentHash === publishedBefore.contentHash,
  "Saving Draft must not mutate the existing Published Version snapshot.");
  console.log("✓ Draft save leaves Published Version snapshot unchanged");
} finally {
  if (createdPageIds.length) {
    await prisma.buildingPublicationEvent.deleteMany({ where: { pageId: { in: createdPageIds } } }).catch(() => {});
    await prisma.buildingPublishedVersion.deleteMany({ where: { pageId: { in: createdPageIds } } }).catch(() => {});
    await prisma.buildingPageDraft.deleteMany({ where: { pageId: { in: createdPageIds } } }).catch(() => {});
    await prisma.buildingPage.deleteMany({ where: { id: { in: createdPageIds } } }).catch(() => {});
  }
  if (userId) await prisma.user.deleteMany({ where: { id: userId } }).catch(() => {});
  if (adminId && originalAdminHash) await prisma.user.update({ where: { id: adminId }, data: { passwordHash: originalAdminHash } }).catch(() => {});
  await prisma.$disconnect().catch(() => {});
  child.kill("SIGTERM");
  await delay(300);
}
