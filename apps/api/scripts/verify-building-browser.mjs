import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

const port = 4175;
const base = `http://127.0.0.1:${port}`;
const preview = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"], { cwd: process.cwd(), env: process.env, stdio: ["ignore", "pipe", "pipe"] });
let log = "";
preview.stdout.on("data", chunk => { log += chunk.toString(); });
preview.stderr.on("data", chunk => { log += chunk.toString(); });
const assert = (value, message) => { if (!value) throw new Error(message); };
const findNode = (node, predicate) => predicate(node) ? node : (node.children ?? []).map(child => findNode(child, predicate)).find(Boolean) ?? null;
const clickExposedNode = async (locator, modifiers = []) => {
  const point = await locator.evaluate(element => {
    const rect = element.getBoundingClientRect();
    for (let y = 3; y < rect.height; y += 6) {
      for (let x = 3; x < rect.width; x += 6) {
        const hit = document.elementFromPoint(rect.left + x, rect.top + y);
        if (hit?.closest("[data-building-node-id]") === element && !hit.closest("[data-resize-handle]") && !hit.closest("[contenteditable=true]")) return { x, y };
      }
    }
    return null;
  });
  assert(point, "The Canvas Component must expose a clickable point that is not covered by another Component.");
  await locator.click({ position: point, modifiers });
};
const headers = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS", "access-control-allow-headers": "Content-Type,Authorization", "cache-control": "no-store" };
const json = (route, status, value) => route.fulfill({ status, contentType: "application/json", headers, body: JSON.stringify(value) });
const pageId = "00000000-0000-4000-8000-000000000111";
const contextualPageId = "00000000-0000-4000-8000-000000000121";
const targetSlug = "published-target";
const blank = { schemaVersion: 1, root: { id: "root", type: "Section", props: { background: "#FFFFFF", padding: "24px" }, children: [] } };
let draft = { id: "00000000-0000-4000-8000-000000000211", pageId, revision: 1, content: blank };
let page = { id: pageId, title: "Browser Test Page", slug: "browser-test-page", exposure: "UNLISTED", activeVersionNumber: null, draft };
const contextualDraft = { id: "00000000-0000-4000-8000-000000000221", pageId: contextualPageId, revision: 1, content: blank };
const contextualPage = { id: contextualPageId, title: "Contextual Edit Page", slug: "contextual-edit-page", exposure: "NAVIGATION", activeVersionNumber: 1, draft: contextualDraft };
const applicationVocabularyPageId = "00000000-0000-4000-8000-000000000131";
const applicationGraphPageId = "00000000-0000-4000-8000-000000000132";
const applicationVocabularyContent = { schemaVersion: 1, root: { id: "root", type: "Section", props: { padding: "24px", width: "100%" }, children: [{ id: "vocabulary-title", type: "VocabularyPageTitle", props: { width: "100%" }, children: [] }, { id: "vocabulary-row", type: "Row", props: { width: "100%", gap: "24px", align: "start" }, children: [{ id: "vocabulary-list", type: "VocabularyWordList", props: { width: "27%" }, responsiveProps: { mobile: { width: "100%" } }, children: [] }, { id: "vocabulary-detail", type: "Column", props: { width: "70%", gap: "16px" }, responsiveProps: { mobile: { width: "100%" } }, children: [{ id: "vocabulary-form", type: "VocabularyAddEditForm", props: { width: "100%" }, children: [] }, { id: "vocabulary-selected", type: "VocabularySelectedWord", props: { width: "100%" }, children: [] }, { id: "vocabulary-senses", type: "VocabularySenseList", props: { width: "100%" }, children: [] }] }] }] } };
const applicationGraphContent = { schemaVersion: 1, root: { id: "root", type: "Section", props: { padding: "24px" }, children: [{ id: "graph-runtime", type: "ApplicationRegion", props: { regionKey: "GRAPH" }, children: [] }] } };
const applicationVocabularyDraft = { id: "00000000-0000-4000-8000-000000000231", pageId: applicationVocabularyPageId, revision: 1, content: structuredClone(applicationVocabularyContent) };
const applicationGraphDraft = { id: "00000000-0000-4000-8000-000000000232", pageId: applicationGraphPageId, revision: 1, content: applicationGraphContent };
const applicationVocabularyPage = { id: applicationVocabularyPageId, title: "Application Vocabulary Page", slug: "application-vocabulary-page", exposure: "UNLISTED", activeVersionNumber: 1, applicationPageKey: null, draft: applicationVocabularyDraft };
const applicationGraphPage = { id: applicationGraphPageId, title: "Application Graph Page", slug: "application-graph-page", exposure: "UNLISTED", activeVersionNumber: 1, applicationPageKey: null, draft: applicationGraphDraft };
applicationVocabularyPage.applicationPageKey = "VOCABULARY";
let applicationBindings = [{ key: "VOCABULARY", page: applicationVocabularyPage }, { key: "GRAPH", page: null }];
let rejectContextualEditMode = false;
let mockRole = "ADMIN";
let forceGraphEditModeRefresh = false;
let graphEditModeRetryCount = 0;
let releaseGraphEditModeRetry = () => undefined;
let signalGraphEditModeRetryStarted = () => undefined;
const graphEditModeRetryStarted = new Promise(resolve => { signalGraphEditModeRetryStarted = resolve; });
const graphEditModeRetryGate = new Promise(resolve => { releaseGraphEditModeRetry = resolve; });

let savedContent = null;
let lastPutContent = null;
let failNextSaves = 0;
let conflictNextSave = false;
let saveDelayMs = 0;
const publishedTarget = { id: "00000000-0000-4000-8000-000000000112", title: "Published Target", slug: targetSlug, exposure: "PAGE_LINK", activeVersionNumber: 1, draft: null };
const unpublishedTarget = { id: "00000000-0000-4000-8000-000000000113", title: "Unpublished Target", slug: "unpublished-target", exposure: "PAGE_LINK", activeVersionNumber: null, draft: null };
const pages = [publishedTarget, unpublishedTarget, page, contextualPage, applicationVocabularyPage, applicationGraphPage];
const shared = { text: { type: "String", group: "Content" }, label: { type: "String", group: "Content" }, background: { type: "Color", group: "Appearance" }, color: { type: "Color", group: "Appearance" }, padding: { type: "String", group: "Layout" }, width: { type: "String", group: "Layout" }, height: { type: "String", group: "Layout" }, offsetX: { type: "Number", group: "Layout" }, offsetY: { type: "Number", group: "Layout" }, rotation: { type: "Number", group: "Layout" }, hidden: { type: "Boolean", group: "Advanced" } };
const types = ["Section","Container","Column","Row","Grid","Stack","Spacer","Text","Heading","Image","Icon","Divider","Badge","Link","Button","Input","Select","Empty State","Error State","ApplicationRegion","VocabularyPageTitle","VocabularyWordList","VocabularyAddEditForm","VocabularySelectedWord","VocabularySenseList"];
const schemas = Object.fromEntries(types.map(type => [type, {
  ...shared,
  ...(type === "Spacer" ? { height: { type: "String", group: "Layout" } } : {}),
  ...(["Column","Row","Grid","Stack"].includes(type) ? { gap: { type: "String", group: "Layout" } } : {}),
  ...(type === "Row" ? { align: { type: "Enum", group: "Layout", values: ["start","center","end","stretch"] } } : {}),
  ...(type === "Grid" ? { columns: { type: "Number", group: "Layout", min: 1, max: 12, step: 1 } } : {}),
  ...(["Text","Heading"].includes(type) ? { fontSize: { type: "String", group: "Appearance", units: ["px","rem"] } } : {}),
  ...(type === "Heading" ? { level: { type: "Enum", group: "Content", values: ["h1","h2","h3","h4","h5","h6"] } } : {}),
  ...(type === "Image" ? { src: { type: "ImageReference", group: "Content" }, alt: { type: "String", group: "Content" }, fit: { type: "Enum", group: "Appearance", values: ["contain","cover","fill"] } } : {}),
  ...(type === "Icon" ? { name: { type: "String", group: "Content", required: true } } : {}),
  ...(type === "Divider" ? { thickness: { type: "Number", group: "Appearance", min: 1, max: 12, step: 1 } } : {}),
  ...(["Badge","Button"].includes(type) ? { variant: { type: "Enum", group: "Appearance", values: type === "Badge" ? ["neutral","info","success","warning","danger"] : ["primary","secondary","tertiary"] } } : {}),
  ...(type === "Link" ? { targetSlug: { type: "String", group: "Behavior" }, openInNewTab: { type: "Boolean", group: "Behavior" } } : {}),
  ...(["Button","Input","Select"].includes(type) ? { disabled: { type: "Boolean", group: "Behavior" } } : {}),
  ...(type === "Input" || type === "Select" ? { placeholder: { type: "String", group: "Content" }, required: { type: "Boolean", group: "Behavior" } } : {}),
  ...(type === "Select" ? { options: { type: "Array", group: "Content" } } : {}),
  ...(type === "ApplicationRegion" ? { regionKey: { type: "Enum", group: "Advanced", values: ["VOCABULARY", "GRAPH"], required: true } } : {}),
  ...(["Empty State","Error State"].includes(type) ? { description: { type: "String", group: "Content" } } : {}),
}]));

async function main() {
  for (let i = 0; i < 60; i += 1) {
    try { if ((await fetch(base)).ok) break; } catch {}
    if (preview.exitCode !== null) throw new Error(log);
    await delay(500);
  }
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  try {
    const pageView = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await pageView.route("https://lexigraph-beta.onrender.com/api/**", async route => {
      const request = route.request(), url = new URL(request.url()), path = url.pathname, method = request.method();
      if (method === "OPTIONS") return route.fulfill({ status: 204, headers, body: "" });
      if (path === "/api/health/ready") return json(route, 200, { status: "READY", service: "lexigraph-api", dependencies: { database: "READY" } });
      if (path === "/api/auth/setup-status") return json(route, 200, { adminExists: true });
      if (path === "/api/auth/login") return json(route, 200, { accessToken: "building-test-access", refreshToken: "building-test-refresh", tokenType: "Bearer", expiresIn: 900 });
      if (path === "/api/auth/refresh" && method === "POST") return json(route, 200, { accessToken: "building-test-access-rotated", refreshToken: "building-test-refresh-rotated", tokenType: "Bearer", expiresIn: 900 });
      if (path === "/api/auth/me") return json(route, 200, { id: "00000000-0000-4000-8000-000000000010", username: "owner", role: mockRole, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" });
      if (path === "/api/users/me/appearance") return json(route, 200, { mode: "light", accentColor: "#4f46e5" });
      if (path === "/api/workspaces") return json(route, 200, [{ id: "00000000-0000-4000-8000-000000000141", name: "Default Workspace", isDefault: true }]);
      if (path === "/api/workspaces/00000000-0000-4000-8000-000000000141/word-profiles") return json(route, 200, [{ id: "00000000-0000-4000-8000-000000000151", headword: "resilient", lexicalType: "WORD", pronunciation: "/rɪˈzɪliənt/", cefrBand: "B2", senses: [{ id: "00000000-0000-4000-8000-000000000161", partOfSpeech: "ADJECTIVE", vietnameseMeaning: "kiên cường", definition: "Able to recover quickly.", examples: [] }] }]);
      if (path === "/api/media/me") return json(route, 200, { avatar: null, avatarInitial: "O", preferences: [] });
      if (path.startsWith("/api/media/assets/") && path.endsWith("/read-url")) return json(route, 200, { url: `https://mock-media.test/${path.split("/")[4]}` });
      if (path === "/api/admin-diagnostic/public-settings") return json(route, 200, { icon: null });
      if (path === "/api/building/application-pages" && method === "GET") return json(route, 200, applicationBindings);
      if (path === "/api/building/application-pages/VOCABULARY" && method === "PUT") {
        const body = request.postDataJSON();
        applicationVocabularyPage.applicationPageKey = body.pageId ? "VOCABULARY" : null;
        applicationBindings = applicationBindings.map(item => item.key === "VOCABULARY" ? { key: "VOCABULARY", page: body.pageId ? applicationVocabularyPage : null } : item);
        return json(route, 200, applicationBindings[0]);
      }
      if (path === "/api/building/application-pages/GRAPH" && method === "PUT") {
        const body = request.postDataJSON();
        applicationGraphPage.applicationPageKey = body.pageId ? "GRAPH" : null;
        applicationBindings = applicationBindings.map(item => item.key === "GRAPH" ? { key: "GRAPH", page: body.pageId ? applicationGraphPage : null } : item);
        return json(route, 200, applicationBindings[1]);
      }
      if (path === "/api/building/application-pages/VOCABULARY" && method === "GET" && applicationVocabularyPage.applicationPageKey === "VOCABULARY") return json(route, 200, { key: "VOCABULARY", pageId: applicationVocabularyPageId, page: { title: applicationVocabularyPage.title, slug: applicationVocabularyPage.slug }, content: applicationVocabularyContent, versionNumber: 1 });
      if (path === "/api/building/application-pages/GRAPH" && method === "GET" && applicationGraphPage.applicationPageKey === "GRAPH") return json(route, 200, { key: "GRAPH", pageId: applicationGraphPageId, page: { title: applicationGraphPage.title, slug: applicationGraphPage.slug }, content: applicationGraphContent, versionNumber: 1 });
      if (path === "/api/building/application-pages/VOCABULARY/edit-mode" && method === "GET" && applicationVocabularyPage.applicationPageKey === "VOCABULARY") return json(route, 200, { pageId: applicationVocabularyPageId, draftId: applicationVocabularyDraft.id, revision: applicationVocabularyDraft.revision });
      if (path === "/api/building/application-pages/GRAPH/edit-mode" && method === "GET" && applicationGraphPage.applicationPageKey === "GRAPH") {
        if (forceGraphEditModeRefresh && graphEditModeRetryCount++ === 0) return json(route, 401, { message: "Access token expired." });
        if (forceGraphEditModeRefresh) { signalGraphEditModeRetryStarted(); await graphEditModeRetryGate; }
        return json(route, 200, { pageId: applicationGraphPageId, draftId: applicationGraphDraft.id, revision: applicationGraphDraft.revision });
      }
      if (path === "/api/building/public/navigation-triggers") return json(route, 200, [{
        id: "00000000-0000-4000-8000-000000000212", label: "Contextual Edit Page", pageId: contextualPageId, position: 0,
        page: { title: "Contextual Edit Page", slug: "contextual-edit-page", activeVersionNumber: 1 },
      }]);
      if (path === "/api/building/public/contextual-edit-page") return json(route, 200, { content: blank, page: { title: "Contextual Edit Page", slug: "contextual-edit-page" } });
      if (path === `/api/building/pages/${applicationVocabularyPageId}/edit-mode` && method === "GET") return json(route, 200, { pageId: applicationVocabularyPageId, draftId: applicationVocabularyDraft.id, revision: applicationVocabularyDraft.revision });
      if (path === `/api/building/pages/${applicationGraphPageId}/edit-mode` && method === "GET") return json(route, 200, { pageId: applicationGraphPageId, draftId: applicationGraphDraft.id, revision: applicationGraphDraft.revision });
      if (path === `/api/building/pages/${contextualPageId}/edit-mode` && method === "GET") {
        if (rejectContextualEditMode) return json(route, 400, { message: "Page Link target must reference an already-published Page Link destination." });
        return json(route, 200, {
          pageId: contextualPageId, draftId: contextualDraft.id, revision: contextualDraft.revision,
          title: contextualPage.title, slug: contextualPage.slug,
        });
      }
      if (path === `/api/building/pages/${contextualPageId}` && method === "GET") return json(route, 200, contextualPage);

      if (path === `/api/building/pages/${applicationVocabularyPageId}` && method === "GET") return json(route, 200, applicationVocabularyPage);
      if (path === `/api/building/pages/${applicationVocabularyPageId}/draft` && method === "PUT") {
        const body = request.postDataJSON();
        if (body.expectedRevision !== applicationVocabularyDraft.revision) return json(route, 409, { message: "Application Page Draft revision conflict." });
        applicationVocabularyDraft.content = structuredClone(body.content);
        applicationVocabularyDraft.revision += 1;
        return json(route, 200, applicationVocabularyDraft);
      }
      if (path === `/api/building/pages/${applicationGraphPageId}` && method === "GET") return json(route, 200, applicationGraphPage);
      if (path === `/api/building/pages/${applicationVocabularyPageId}/versions` && method === "GET") return json(route, 200, { versions: [], events: [] });
      if (path === `/api/building/pages/${applicationGraphPageId}/versions` && method === "GET") return json(route, 200, { versions: [], events: [] });
      if (path === "/api/building/pages" && method === "GET") return json(route, 200, pages.map(item => ({ ...item, draft: item.draft ? { revision: item.draft.revision, updatedAt: new Date().toISOString() } : null })));
      if (path === "/api/building/pages" && method === "POST") return json(route, 201, page);
      if (path === `/api/building/pages/${pageId}` && method === "GET") return json(route, 200, page);
      if (path === `/api/building/pages/${pageId}/versions` && method === "GET") return json(route, 200, { versions: [], events: [] });
      if (path === `/api/building/pages/${pageId}/draft` && method === "PUT") {
        const body = request.postDataJSON();
        if (saveDelayMs) await delay(saveDelayMs);
        if (conflictNextSave) {
          conflictNextSave = false;
          draft = { revision: draft.revision + 1, content: draft.content };
          page = { ...page, draft };
          return json(route, 409, { message: "Draft revision conflict: reload before saving." });
        }
        if (failNextSaves > 0) {
          failNextSaves -= 1;
          return json(route, 503, { message: "Simulated Draft save failure." });
        }
        const persistedContent = structuredClone(body.content);
        lastPutContent = structuredClone(body.content);
        savedContent = structuredClone(persistedContent);
        draft = { revision: draft.revision + 1, content: structuredClone(persistedContent) };
        page = { ...page, draft };
        return json(route, 200, draft);
      }
      if (path === "/api/building/components") return json(route, 200, []);
      if (path === "/api/building/navigation-triggers") return json(route, 200, []);
      if (path === "/api/building/property-defaults") return json(route, 200, { revision: 1, defaults: {} });
      if (path === "/api/building/state-definitions") return json(route, 200, { revision: 1, definitions: [] });
      if (path === "/api/building/property-schemas") return json(route, 200, { schemaVersion: 1, components: schemas });
      if (path === "/api/building/actions") return json(route, 200, [{ id: "A001", key: "NAVIGATE_TO_PUBLISHED_PAGE", version: 1, roles: ["ADMIN","USER"], sideEffect: "NAVIGATION", preview: "SIMULATE" }]);
      if (path === "/api/building/data-bindings") return json(route, 200, [{ id: "D001", key: "PAGE_TITLE", type: "String" }, { id: "D002", key: "PAGE_SLUG", type: "String" }]);
      return json(route, 404, { message: `Unexpected API request: ${method} ${path}` });
    });
    await pageView.goto(base, { waitUntil: "domcontentloaded" });
    await pageView.getByRole("heading", { name: "Welcome back." }).waitFor();
    await pageView.getByLabel("Username").fill("owner");
    await pageView.getByLabel("Password").fill("test-password");
    await pageView.getByRole("button", { name: /Sign in/ }).click();
    await pageView.getByRole("button", { name: "Admin" }).waitFor();
    await pageView.getByRole("button", { name: "Admin", exact: true }).click();
    await pageView.getByRole("button", { name: "Custom Configuration", exact: true }).click();
    await pageView.getByRole("button", { name: /Edit Mode/ }).click();
    const hiddenUiToggle = pageView.getByRole("checkbox", { name: "Enable global Edit Mode" });
    assert(!(await hiddenUiToggle.isChecked()), "Global Edit Mode must default to OFF after sign-in.");
    await hiddenUiToggle.check();
    await pageView.getByRole("button", { name: "Từ vựng", exact: true }).click();
    await pageView.getByRole("heading", { name: "Vocabulary workspace", exact: true }).waitFor();
    await pageView.getByRole("heading", { name: "resilient", exact: true }).waitFor();
    await pageView.getByText("kiên cường", { exact: true }).waitFor();
    assert(await pageView.locator(".page-edit-entry-point button").count() === 1, "Global Edit Mode state must survive navigation and reveal the current Page button.");
    const vocabularyEdit = pageView.locator(".page-edit-entry-point button");
    await vocabularyEdit.waitFor();
    await vocabularyEdit.click();
    await pageView.locator(".building-editor-fullscreen").waitFor();
    const vocabularyCanvas = pageView.locator(".building-canvas-area");
    const vocabularyNodeIds = ["vocabulary-title", "vocabulary-list", "vocabulary-form", "vocabulary-selected", "vocabulary-senses"];
    for (const nodeId of vocabularyNodeIds) {
      assert(await vocabularyCanvas.locator(`[data-building-node-id="${nodeId}"]`).count() === 1, "Vocabulary Editor Canvas must render the functional block node " + nodeId + ".");
    }
    const protectedWordList = pageView.locator('[data-building-node-id="vocabulary-list"]');
    await protectedWordList.click();
    assert(await pageView.locator(".building-editor-shell").getAttribute("data-toolbar-state") === "settings", "Clicking a Canvas component must open State Setting Comps.");
    await pageView.locator(".building-canvas-scroll").click({ position: { x: 4, y: 4 } });
    assert(await pageView.locator(".building-editor-shell").getAttribute("data-toolbar-state") === "comps", "Clicking empty Canvas must return to State Comps.");
    await protectedWordList.click();
    assert(await pageView.locator(".building-editor-shell").getAttribute("data-toolbar-state") === "settings", "Clicking the already-selected Canvas component must reopen its settings.");
    await pageView.getByRole("button", { name: "advanced", exact: true }).click();
    assert(await pageView.getByRole("button", { name: "Duplicate selection", exact: true }).isDisabled(), "Functional Vocabulary blocks must not be duplicable.");
    assert(await pageView.getByRole("button", { name: "Delete selection", exact: true }).isDisabled(), "Functional Vocabulary blocks must not be deletable.");
    await pageView.locator('[data-building-node-id="vocabulary-selected"]').click();
    await pageView.getByRole("button", { name: "Move up", exact: true }).click();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const vocabularyColumn = findNode(applicationVocabularyDraft.content.root, node => node.type === "Column");
    assert(vocabularyColumn?.children?.[0]?.type === "VocabularySelectedWord", "A functional block must be movable and the new order must persist in the Draft.");
    await pageView.getByRole("button", { name: "Exit", exact: true }).click();
    await pageView.waitForURL(/\/admin\/custom-configuration\/building-mode\/drafts$/);

    await pageView.getByRole("button", { name: "Map từ vựng", exact: true }).click();
    const graphEdit = pageView.locator(".page-edit-entry-point button");
    await graphEdit.waitFor();
    await graphEdit.click();
    await pageView.getByText(/Graph does not currently have a compatible structured Page asset/).waitFor();

    await pageView.getByRole("button", { name: "Thêm từ", exact: true }).click();
    const addEdit = pageView.locator(".page-edit-entry-point button");
    await addEdit.waitFor();
    await addEdit.click();
    await pageView.getByText(/add does not currently have a compatible structured Page asset/).waitFor();

    await pageView.getByRole("button", { name: "Tài khoản", exact: true }).click();
    const accountEdit = pageView.locator(".page-edit-entry-point button");
    await accountEdit.waitFor();
    await accountEdit.click();
    await pageView.getByText(/account does not currently have a compatible structured Page asset/).waitFor();

    await pageView.getByRole("button", { name: "Giao diện", exact: true }).click();
    const appearanceEdit = pageView.locator(".page-edit-entry-point button");
    await appearanceEdit.waitFor();
    await appearanceEdit.click();
    await pageView.getByText(/appearance does not currently have a compatible structured Page asset/).waitFor();

    await pageView.getByRole("button", { name: "Admin", exact: true }).click();
    const adminEdit = pageView.locator(".page-edit-entry-point button");
    await adminEdit.waitFor();
    await adminEdit.click();
    await pageView.getByText(/overview does not currently have a compatible structured Page asset/).waitFor();

    await pageView.getByRole("button", { name: "Contextual Edit Page", exact: true }).click();
    const editButton = pageView.getByRole("button", { name: "Edit", exact: true });
    await editButton.waitFor();
    const desktopControl = await editButton.evaluate(element => {
      const rect = element.getBoundingClientRect();
      return { position: getComputedStyle(element).position, right: rect.right, width: rect.width, viewport: window.innerWidth };
    });
    assert(desktopControl.position !== "fixed" && desktopControl.width > 0 && desktopControl.right <= desktopControl.viewport,
      "Desktop Page Edit control must remain in document flow and within the viewport.");
    await pageView.setViewportSize({ width: 390, height: 844 });
    const mobileControl = await editButton.evaluate(element => {
      const rect = element.getBoundingClientRect();
      return { position: getComputedStyle(element).position, right: rect.right, width: rect.width, viewport: window.innerWidth };
    });
    assert(mobileControl.position !== "fixed" && mobileControl.width > 0 && mobileControl.right <= mobileControl.viewport,
      "Mobile Page Edit control must remain in document flow and within the viewport.");
    await pageView.setViewportSize({ width: 1280, height: 900 });
    await editButton.click();
    await pageView.waitForURL(/\/admin\/custom-configuration\/building-mode\/edit\?pageId=/);
    await pageView.locator(".building-editor").waitFor();
    assert((await pageView.locator(".building-editor-toolbar strong").textContent())?.includes("Contextual Edit Page"),
      "A Page Edit button must open the exact Page Draft in the shared editor.");
    assert(pageView.url().includes(contextualPageId), "The editor route must retain the exact Page UUID.");
    await pageView.getByRole("button", { name: "Exit", exact: true }).click();
    await pageView.waitForURL(/\/admin\/custom-configuration\/building-mode\/drafts$/);

    rejectContextualEditMode = true;
    await pageView.getByRole("button", { name: "Contextual Edit Page", exact: true }).click();
    // The sidebar trigger label exists before navigation completes. Wait for the
    // destination Page to finish loading before asserting its Page-level controls.
    await pageView.locator(".workspace-topbar").getByText("Contextual Edit Page", { exact: true }).waitFor();
    await pageView.getByRole("button", { name: "Edit", exact: true }).waitFor();
    await pageView.getByRole("button", { name: "Edit", exact: true }).click();
    await pageView.getByText("Edit is unavailable for this Page.", { exact: true }).waitFor();
    await pageView.getByText("Page Link target must reference an already-published Page Link destination.", { exact: true }).waitFor();
    assert(await pageView.getByRole("button", { name: "Open Drafts & Pages to fix", exact: true }).count() === 0,
      "Edit Mode diagnostics must not direct Admins to configure Adapter infrastructure.");

    await pageView.getByRole("button", { name: "Admin", exact: true }).click();
    await pageView.getByRole("button", { name: "Custom Configuration", exact: true }).click();
    await pageView.getByRole("button", { name: /Edit Mode/ }).click();
    await hiddenUiToggle.uncheck();
    await pageView.getByRole("button", { name: "Map từ vựng", exact: true }).click();
    assert(await pageView.getByRole("button", { name: "Edit", exact: true }).count() === 0,
      "Turning global Edit Mode OFF must hide every Page Edit button.");
    await pageView.getByRole("button", { name: "Admin", exact: true }).click();
    await pageView.getByRole("button", { name: "Custom Configuration", exact: true }).click();
    await pageView.getByRole("button", { name: /Edit Mode/ }).click();
    await hiddenUiToggle.check();
    await pageView.getByRole("button", { name: "Map từ vựng", exact: true }).click();
    await pageView.getByRole("button", { name: "Edit", exact: true }).waitFor();
    await pageView.setViewportSize({ width: 390, height: 844 });
    const mobileEditEntry = await pageView.getByRole("button", { name: "Edit", exact: true }).boundingBox();
    assert(mobileEditEntry && mobileEditEntry.x >= 0 && mobileEditEntry.x + mobileEditEntry.width <= 390,
      "The Page Edit entry point must remain visible and in-flow on mobile.");
    await pageView.setViewportSize({ width: 1440, height: 900 });
    console.log("✓ Global Edit Mode settings, Admin-only Page buttons, exact Page resolution, unsupported-Page diagnostics and desktop/mobile visibility");


    await pageView.getByRole("button", { name: "Admin" }).click();
    await pageView.getByRole("button", { name: "Custom Configuration" }).click();
    await pageView.locator(".workspace-main").evaluate(element => { element.style.setProperty("--media-workspace-image", 'url("https://background.test/global.png")'); element.style.setProperty("--media-workspace-fit", "cover"); });
    assert((await pageView.locator(".workspace-main").evaluate(element => getComputedStyle(element, "::before").backgroundImage)).includes("global.png"), "The Global APPLICATION background must cover Custom Configuration.");
    await pageView.getByRole("button", { name: /Building Mode/ }).click();
    await pageView.locator(".building-mode-subnav").waitFor();
    const editorShell = pageView.locator(".building-mode-page");
    await pageView.locator(".building-mode-page").evaluate(element => { element.style.setProperty("--media-workspace-image", 'url("https://background.test/global.png")'); element.style.setProperty("--media-workspace-fit", "cover"); element.style.setProperty("--media-panel-image", 'url("https://background.test/local.png")'); element.style.setProperty("--media-panel-fit", "cover"); });
    assert((await pageView.locator(".building-mode-page").evaluate(element => getComputedStyle(element, "::before").backgroundImage)).includes("global.png"), "The Global APPLICATION background must cover Building Mode.");
    assert((await pageView.locator(".building-mode-page").evaluate(element => getComputedStyle(element, "::after").backgroundImage)).includes("local.png"), "The PANEL background must be available as a local override.");
    const landingBox = await editorShell.boundingBox();
    const landingNav = pageView.locator(".sidebar");
    assert(landingBox && await editorShell.evaluate(element => getComputedStyle(element).position !== "fixed"), "Building Mode landing page must remain in normal application layout, not use the fullscreen editor overlay.");
    assert(await landingNav.isVisible(), "The primary Navigation Bar must remain visible on the Building Mode landing page.");
    assert(await pageView.evaluate(() => !!document.elementFromPoint(10, 100)?.closest(".sidebar")), "The primary Navigation Bar must remain hit-testable on the Building Mode landing page.");
    const taskbars = pageView.locator(".building-mode-subnav > button");
    assert(await taskbars.count() === 3, "Building Mode must expose exactly three taskbar destinations.");
    assert(await taskbars.first().evaluate(element => getComputedStyle(element.parentElement).flexDirection) === "column", "Building Mode destinations must be presented as horizontal taskbar rows.");
    await taskbars.nth(1).click();
    assert(pageView.url().endsWith("/admin/custom-configuration/building-mode/drafts"), "Draft must open its own routed Page.");
    await pageView.goBack();
    await pageView.waitForURL(/\/admin\/custom-configuration\/building-mode\/create$/);
    assert(await pageView.locator(".building-mode-subnav > button").nth(0).getAttribute("aria-current") === "page", "Browser history must restore the Create new draft Page.");

    await pageView.getByLabel("Page title").fill("Browser Test Page");
    await pageView.getByRole("button", { name: "Create Page and Draft" }).click();
    await pageView.locator(".building-editor").waitFor();
    const editorHeading = await pageView.locator(".building-editor-toolbar strong").textContent();
    assert(editorHeading?.includes("Browser Test Page"), "Created Page did not open in the Building editor.");
    assert(await pageView.locator(".building-mode-page").evaluate(element => element.classList.contains("building-editor-fullscreen")), "An opened Draft Editor must activate the dedicated fullscreen shell.");
    const editorBox = await pageView.locator(".building-editor-fullscreen").boundingBox();
    assert(editorBox && editorBox.x === 0 && editorBox.y === 0 && editorBox.width === 1440 && editorBox.height === 900, "An opened Draft Editor must occupy the full viewport.");
    assert(await pageView.evaluate(() => !!document.elementFromPoint(10, 100)?.closest(".building-editor-fullscreen")), "The fullscreen Draft Editor must cover the application Navigation Bar.");
    const initialDraftContent = JSON.stringify(draft.content);
    const editorBody = pageView.locator(".building-editor-body");
    const toolbarOne = pageView.locator(".building-toolbar-one");
    const editorCanvas = pageView.locator(".building-canvas-area");
    const nestTab = pageView.getByRole("button", { name: "Nest", exact: true });
    await pageView.setViewportSize({ width: 900, height: 900 });
    assert(await editorBody.getAttribute("data-toolbar-state") === "comps", "The compact Editor must open in State Comps.");
    assert(await toolbarOne.isVisible() && await editorCanvas.isVisible(), "Compact Editor must retain both approved Toolbar [1] and Canvas regions.");
    assert(await toolbarOne.evaluate(element => getComputedStyle(element).gridRowStart) === "2", "Toolbar [1] must occupy the bottom Editor row.");
    assert(await editorCanvas.evaluate(element => getComputedStyle(element).gridRowStart) === "1", "Canvas must occupy the main upper Editor row.");
    assert(await toolbarOne.evaluate(element => getComputedStyle(element).gridColumnStart) === "1", "Toolbar [1] must span the Editor width.");
    assert(await nestTab.isVisible() && await nestTab.isDisabled(), "Nest must remain fixed and disabled during Phase 2.");
    await pageView.setViewportSize({ width: 390, height: 844 });
    assert(await toolbarOne.isVisible() && await editorCanvas.isVisible(), "Mobile Editor must keep Toolbar [1] and Canvas reachable.");
    assert(await toolbarOne.evaluate(element => getComputedStyle(element).gridRowStart) === "2", "Mobile Toolbar [1] must occupy the bottom Editor row.");
    assert(await editorCanvas.evaluate(element => getComputedStyle(element).gridRowStart) === "1", "Mobile Canvas must occupy the main upper Editor row.");
    assert(await toolbarOne.evaluate(element => getComputedStyle(element).gridColumnStart) === "1", "Mobile Toolbar [1] must span the Editor width.");
    assert(await nestTab.isVisible() && await nestTab.isDisabled(), "Mobile Nest tab must remain visible and disabled.");
    assert(await pageView.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "Mobile Building Mode must not introduce page-level horizontal overflow.");
    await pageView.setViewportSize({ width: 1440, height: 900 });
    assert(await toolbarOne.isVisible() && await editorCanvas.isVisible() && await editorBody.getAttribute("data-toolbar-state") === "comps", "Wide Editor must preserve the approved Toolbar [1] and Canvas regions in State Comps.");
    assert(JSON.stringify(draft.content) === initialDraftContent, "Editor viewport changes must not mutate Draft content or revision.");
    await pageView.getByRole("button", { name: "tablet", exact: true }).click();
    assert((await pageView.locator(".building-canvas-meta").innerText()).includes("768px"), "Tablet Page preview must use the existing 768px frame.");
    await pageView.getByRole("button", { name: "mobile", exact: true }).click();
    assert((await pageView.locator(".building-canvas-meta").innerText()).includes("390px"), "Mobile Page preview must use the existing 390px frame.");
    await pageView.getByRole("button", { name: "desktop", exact: true }).click();
    assert(JSON.stringify(draft.content) === initialDraftContent, "Switching Page preview breakpoints must not mutate Draft content.");
    const zoomValue = pageView.getByRole("button", { name: "Reset zoom to 100 percent" });
    const canvasStage = pageView.locator(".building-canvas-stage");
    assert(await zoomValue.innerText() === "100%", "A newly opened Draft must start at 100% Canvas zoom.");
    await pageView.getByRole("button", { name: "Zoom in" }).click();
    assert(await zoomValue.innerText() === "110%", "Zoom In must increase Canvas scale by one step.");
    assert(await canvasStage.evaluate(element => element.getBoundingClientRect().width) > 1440, "Zoom In must visually scale the Canvas without changing the Page frame width.");
    await pageView.getByRole("button", { name: "Zoom out" }).click();
    assert(await zoomValue.innerText() === "100%", "Zoom Out must return the Canvas to its prior scale.");
    await pageView.getByRole("button", { name: "Fit page" }).click();
    assert(await zoomValue.innerText() !== "100%", "Fit Page must calculate a scale for the available Canvas viewport.");
    await zoomValue.click();
    assert(await zoomValue.innerText() === "100%", "The 100% control must reset Canvas zoom.");

    assert(await pageView.getByRole("button", { name: "ApplicationRegion", exact: true }).count() === 0, "Protected ApplicationRegion must not be exposed as a manually configurable Component.");
    await pageView.getByRole("button", { name: /^TEXT/ }).click();
    await pageView.getByRole("button", { name: "Text", exact: true }).click();
    const layerButtons = pageView.locator(".building-canvas-area [data-building-node-id]");
    const addedNodeId = await layerButtons.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-building-node-id")).filter(id => id && id !== "root").at(-1) ?? null);
    const canvasText = layerButtons.last();
    assert(addedNodeId, "Inserted Canvas Component must expose a stable node ID.");
    await pageView.waitForFunction(id => {
      const frame = document.querySelector(".building-page-frame");
      const node = document.querySelector(`[data-building-node-id="${id}"]`);
      if (!frame || !node) return false;
      const a = frame.getBoundingClientRect(), b = node.getBoundingClientRect();
      return Math.abs(a.left + a.width / 2 - b.left - b.width / 2) <= 2 && Math.abs(a.top + a.height / 2 - b.top - b.height / 2) <= 2;
    }, addedNodeId);
    const frameBox = await pageView.locator(".building-page-frame").boundingBox();
    const beforeDrag = await pageView.locator(`[data-building-node-id="${addedNodeId}"]`).boundingBox();
    assert(frameBox && beforeDrag, "Inserted Canvas Component must be measurable for center-placement and pointer-drag acceptance.");
    const centerGeometry = await pageView.evaluate(id => {
      const frame = document.querySelector(".building-page-frame");
      const node = document.querySelector(`[data-building-node-id="${id}"]`);
      if (!frame || !node) return null;
      const a = frame.getBoundingClientRect(), b = node.getBoundingClientRect();
      return { frame: { x: a.x, y: a.y, width: a.width, height: a.height }, node: { x: b.x, y: b.y, width: b.width, height: b.height }, delta: { x: a.x + a.width / 2 - b.x - b.width / 2, y: a.y + a.height / 2 - b.y - b.height / 2 } };
    }, addedNodeId);
    assert(centerGeometry && Math.abs(centerGeometry.delta.x) <= 2 && Math.abs(centerGeometry.delta.y) <= 2, `Newly added Components must be centered in the Page Canvas. Geometry: ${JSON.stringify(centerGeometry)}`);
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const centeredText = savedContent.root.children.find(node => node.type === "Text");
    assert(centeredText, "Centered Text Component must persist in the Draft.");
    const centeredOffsetX = Number(centeredText.props.offsetX) || 0;
    const centeredOffsetY = Number(centeredText.props.offsetY) || 0;
    await pageView.evaluate(() => { window.__buildingDragTrace = []; for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) document.addEventListener(type, event => window.__buildingDragTrace.push({ type, button: event.button, targetNodeId: event.target instanceof Element ? event.target.closest("[data-building-node-id]")?.getAttribute("data-building-node-id") ?? null : null, x: event.clientX, y: event.clientY }), true); });
    await pageView.mouse.move(beforeDrag.x + beforeDrag.width / 2, beforeDrag.y + beforeDrag.height / 2);
    await pageView.mouse.down();
    await pageView.mouse.move(beforeDrag.x + beforeDrag.width / 2 + 36, beforeDrag.y + beforeDrag.height / 2 + 24, { steps: 4 });
    await pageView.mouse.up();
    await pageView.getByText(/^Unsaved/).first().waitFor();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const draggedText = savedContent?.root?.children?.find(node => node.type === "Text");
    const draggedOffset = draggedText ? { x: Number(draggedText.props.offsetX) || 0, y: Number(draggedText.props.offsetY) || 0 } : null;
    const dragTrace = await pageView.evaluate(() => window.__buildingDragTrace ?? []);
    const dragHandlerState = await pageView.locator(`[data-building-node-id="${addedNodeId}"]`).evaluate(node => ({ readonly: node.dataset.buildingReadonly ?? null, pointerDownSeen: node.dataset.buildingPointerDownSeen ?? null, guard: node.dataset.buildingPointerDownGuard ?? null, start: node.dataset.buildingDragStart ?? null, move: node.dataset.buildingDragMove ?? null, end: node.dataset.buildingDragEnd ?? null }));
    assert(draggedText && Math.abs(draggedOffset.x - centeredOffsetX - 36) <= 1 && Math.abs(draggedOffset.y - centeredOffsetY - 24) <= 1, `Direct Canvas drag must persist the Component's new X/Y position relative to its centered placement. Expected ${JSON.stringify({ x: centeredOffsetX + 36, y: centeredOffsetY + 24 })}, node ${addedNodeId}, received ${JSON.stringify(draggedOffset)}. Pointer trace: ${JSON.stringify(dragTrace)}; handler state: ${JSON.stringify(dragHandlerState)}.`);

    const textNodeId = await canvasText.getAttribute("data-building-node-id");
    assert(textNodeId, "The inserted Text Component must expose its stable node ID.");
    const textNode = pageView.locator(`[data-building-node-id="${textNodeId}"]`);
    await textNode.dblclick();
    const inlineEditor = textNode.locator('p[contenteditable="true"]');
    await inlineEditor.waitFor();
    await inlineEditor.fill("Inline edited text");
    await inlineEditor.press("Enter");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent?.root?.children?.some(node => node.id === textNodeId && node.props.text === "Inline edited text"), "Double-click inline Text editing must commit through Draft history.");

    await textNode.dblclick();
    const cancelledEditor = textNode.locator('p[contenteditable="true"]');
    await cancelledEditor.fill("This edit must be cancelled");
    await cancelledEditor.press("Escape");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent?.root?.children?.some(node => node.id === textNodeId && node.props.text === "Inline edited text"), "Escape must cancel inline editing without mutating the Draft.");

    const resizeHandle = textNode.locator('[data-resize-handle="se"]');
    const resizeBox = await resizeHandle.boundingBox();
    assert(resizeBox, "A selected Component must expose a bottom-right resize handle.");
    await pageView.mouse.move(resizeBox.x + resizeBox.width / 2, resizeBox.y + resizeBox.height / 2);
    await pageView.mouse.down();
    await pageView.mouse.move(resizeBox.x + resizeBox.width / 2 + 40, resizeBox.y + resizeBox.height / 2 + 24, { steps: 4 });
    await pageView.mouse.up();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const resizedText = savedContent?.root?.children?.find(node => node.id === textNodeId);
    assert(typeof resizedText?.props.width === "string" && typeof resizedText?.props.height === "string", "Canvas resize must persist typed width and height properties.");

    await pageView.locator(".building-canvas-scroll").click({ position: { x: 4, y: 4 } });
    await pageView.getByRole("button", { name: /^TEXT/ }).click();
    await pageView.getByRole("button", { name: "Text", exact: true }).click();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const secondTextBox = await canvasText.boundingBox();
    const currentFrameBox = await pageView.locator(".building-page-frame").boundingBox();
    assert(secondTextBox && currentFrameBox && Math.abs(secondTextBox.x + secondTextBox.width / 2 - currentFrameBox.x - currentFrameBox.width / 2) <= 2 && Math.abs(secondTextBox.y + secondTextBox.height / 2 - currentFrameBox.y - currentFrameBox.height / 2) <= 2, "Every newly added Component must be placed at the Page Canvas center.");

    const firstLayerOrder = await layerButtons.nth(1).evaluate(element => Number(getComputedStyle(element).zIndex));
    const secondLayerOrder = await layerButtons.nth(2).evaluate(element => Number(getComputedStyle(element).zIndex));
    assert(firstLayerOrder > secondLayerOrder, "Earlier-added Canvas Components must render in front of later-added Components.");
    await layerButtons.nth(1).click();
    await clickExposedNode(layerButtons.nth(2), ["Shift"]);
    assert(await pageView.locator(".building-properties-title small").innerText() === "2 Components", "Shift+Click must select both Canvas Components.");
    const selectedCanvasNodes = await pageView.locator(".building-page-frame div").evaluateAll(elements => elements.filter(element => getComputedStyle(element).outlineWidth === "2px").length);
    assert(selectedCanvasNodes >= 2, "Canvas did not visually indicate every selected Component.");
    await pageView.getByRole("button", { name: "layout", exact: true }).click();
    await pageView.getByLabel("Width").fill("320px");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent?.root?.children?.length === 2, "Batch selection did not preserve both Components.");
    assert(savedContent.root.children.every(node => node.props.width === "320px"), "Batch width edit did not apply atomically to every selected Component.");
    await pageView.getByRole("button", { name: "Undo" }).click();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent.root.children.every(node => node.props.width !== "320px"), "One Undo did not revert the entire batch Property transaction.");
    await pageView.getByRole("button", { name: "Redo" }).click();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent.root.children.every(node => node.props.width === "320px"), "One Redo did not restore the entire batch Property transaction.");

    const multiIds = savedContent.root.children.map(node => node.id);
    assert(multiIds.length >= 2, "Two sibling Components are required for multi-selection drag acceptance.");
    const firstCanvasNode = pageView.locator(`[data-building-node-id="${multiIds[0]}"]`);
    const secondCanvasNode = pageView.locator(`[data-building-node-id="${multiIds[1]}"]`);
    await layerButtons.nth(1).click();
    await clickExposedNode(secondCanvasNode, ["Shift"]);
    assert(await pageView.locator(".building-properties-title small").innerText() === "2 Components", "Shift+Click must preserve the multi-selection before Canvas drag.");
    const beforeOffsets = new Map(savedContent.root.children.map(node => [node.id, { x: Number(node.props.offsetX ?? 0), y: Number(node.props.offsetY ?? 0) }]));
    const firstBeforeMove = await firstCanvasNode.boundingBox();
    assert(firstBeforeMove, "The first selected Canvas Component must be measurable.");
    await pageView.mouse.move(firstBeforeMove.x + firstBeforeMove.width / 2, firstBeforeMove.y + firstBeforeMove.height / 2);
    await pageView.mouse.down();
    await pageView.mouse.move(firstBeforeMove.x + firstBeforeMove.width / 2 + 18, firstBeforeMove.y + firstBeforeMove.height / 2 + 12, { steps: 3 });
    await pageView.mouse.up();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const movedSelection = new Map(savedContent.root.children.map(node => [node.id, node]));
    console.log("Multi-selection drag diagnostic:", multiIds.map(id => ({ id, before: beforeOffsets.get(id), after: movedSelection.get(id)?.props })));
    for (const id of multiIds) {
      const before = beforeOffsets.get(id), after = movedSelection.get(id);
      assert(before && Number(after?.props.offsetX) === before.x + 18 && Number(after?.props.offsetY) === before.y + 12, "Canvas dragging one selected Component must move every selected sibling by the same delta.");

    }

    await pageView.getByRole("button", { name: "advanced", exact: true }).click();
    assert(await pageView.getByRole("button", { name: /Group in Container/ }).isDisabled(), "Nesting controls must remain disabled until Building Module 2.2.2.");
    assert(await pageView.getByRole("button", { name: /Ungroup Container/ }).isDisabled(), "Ungrouping must remain disabled until Building Module 2.2.2.");
    assert(savedContent.root.children.every(node => node.children.length === 0), "Phase 2 must not introduce child hierarchy through component grouping.");

    // Dragging on the Canvas only positions freely; sibling order is not changed by dropping.
    // A plain click on one member of a multi-selection must collapse to that Component.
    const collapseSourceId = savedContent.root.children[0].id;
    const secondNodeId = savedContent.root.children[1].id;
    const collapseSource = pageView.locator(`[data-building-node-id="${collapseSourceId}"]`);
    await clickExposedNode(collapseSource);
    await pageView.locator(".building-properties-title small").waitFor();
    assert(await pageView.locator(".building-properties-title small").innerText() === "Text", "Clicking a selected Canvas Component must collapse multi-selection to that single Component.");
    await pageView.locator(`[data-building-node-id="${collapseSourceId}"]`).click();
    await clickExposedNode(pageView.locator(`[data-building-node-id="${secondNodeId}"]`), ["Shift"]);
    await pageView.getByText("2 Components", { exact: true }).waitFor();

    await pageView.getByRole("button", { name: "Copy selection" }).click();
    await pageView.getByRole("button", { name: "Paste (2)" }).click();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent.root.children.length === 4, "Paste must add a copy of each selected hierarchy root.");
    const allIdsAfterPaste = savedContent.root.children.map(node => node.id);
    assert(new Set(allIdsAfterPaste).size === 4 && multiIds.every(id => allIdsAfterPaste.includes(id)), "Paste must generate unique IDs while preserving source Components.");

    await pageView.getByRole("button", { name: "Duplicate selection", exact: true }).click();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent.root.children.length === 6 && new Set(savedContent.root.children.map(node => node.id)).size === 6, "Multi-selection duplicate must clone every selected sibling with unique IDs.");
    await pageView.getByRole("button", { name: "Delete selection", exact: true }).last().click();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent.root.children.length === 4, "Multi-selection delete must remove all selected roots in one transaction.");

    
    const phase2Layers = pageView.locator(".building-canvas-area [data-building-node-id]");
    await phase2Layers.nth(1).click();
    const hiddenNodeId = await phase2Layers.nth(1).getAttribute("data-building-node-id");
    await pageView.getByRole("button", { name: "advanced", exact: true }).click();
    await pageView.getByRole("checkbox", { name: "Hidden", exact: true }).check();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const hiddenNode = savedContent.root.children.find(node => node.props.hidden === true);
    assert(hiddenNode && hiddenNode.id === hiddenNodeId, "Hidden must persist as a property while retaining the Component in the Draft.");
    await pageView.getByRole("button", { name: "Live Preview", exact: true }).click();
    assert(await pageView.locator(`[data-building-node-id="${hiddenNodeId}"]`).count() === 0, "Hidden Components must be omitted from Live Preview.");
    await pageView.locator(".building-editor-toolbar").getByRole("button", { name: "Edit", exact: true }).click();
    await pageView.getByRole("button", { name: "advanced", exact: true }).click();
    await pageView.getByRole("checkbox", { name: "Hidden", exact: true }).uncheck();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent.root.children.some(node => node.id === hiddenNodeId && node.props.hidden === false), "Restoring visibility must preserve the same Component identity.");

    await pageView.locator(".building-canvas-scroll").click({ position: { x: 4, y: 4 } });
    const styleTextId = findNode(savedContent.root, node => node.type === "Text")?.id;
    assert(styleTextId, "An existing Text Component must be available for schema-driven settings acceptance.");
    await pageView.locator(`[data-building-node-id="${styleTextId}"]`).click();
    await pageView.getByRole("button", { name: "layout", exact: true }).click();
    await pageView.getByLabel("Width").fill("80%");
    await pageView.getByRole("button", { name: "style", exact: true }).click();
    await pageView.getByLabel("Background").fill("#F1F5F9");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const configuredText = findNode(savedContent.root, node => node.id === styleTextId);
    assert(configuredText?.props.width === "80%", "Schema-driven Layout width must persist for the selected Text Component.");
    assert(configuredText?.props.background === "#F1F5F9", "Schema-driven Appearance properties must persist for the Canvas renderer.");

    // Select the Page root before inserting Button so keyboard arrows test freeform
    // pixel nudging rather than the intentional sibling-reorder behavior inside a Row.
    
    await pageView.locator('[data-building-node-id="root"]').click();
    await pageView.locator(".building-canvas-scroll").click({ position: { x: 4, y: 4 } });
    await pageView.getByRole("button", { name: /^INTERACTIVE/ }).click();
    await pageView.getByRole("button", { name: "Button", exact: true }).click();
    await pageView.getByRole("button", { name: "interactions", exact: true }).click();
    const actionSelect = pageView.getByLabel("Registered Action");
    assert(await actionSelect.locator('option[value="A001"]').count() === 1, "Action selector did not load A001 from the backend registry.");
    await actionSelect.selectOption("A001");
    const publishedPageSelect = pageView.getByLabel("Published Page");
    assert(await publishedPageSelect.locator("option").count() === 2, "A001 must offer only the placeholder and already-published Page Link destinations.");
    assert(await pageView.getByLabel("Published Page slug").count() === 0, "A001 must not expose a free-text slug input.");
    await publishedPageSelect.selectOption(targetSlug);
    const bindingSelect = pageView.getByLabel("Text Data Binding");
    assert(await bindingSelect.locator('option[value="D001"]').count() === 1, "Data Binding selector did not load D001 from the backend registry.");
    await bindingSelect.selectOption("D001");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const button = findNode(savedContent?.root, node => node.type === "Button");
    assert(button?.action?.id === "A001" && button.action.input.slug === targetSlug, "The validated Action reference was not saved.");
    assert(button?.bindings?.some(binding => binding.bindingId === "D001"), "The registered Data Binding was not saved.");

    // Phase 4: Full Preview must use the last server-confirmed snapshot, while
    // Live Preview must immediately reflect the current unsaved editor state.
    const previewButtonId = button.id;
    // Remove the already-verified Data Binding for this visual snapshot check:
    // a live binding intentionally takes precedence over the editable fallback text.
    await pageView.getByRole("button", { name: "interactions", exact: true }).click();
    await pageView.getByLabel("Text Data Binding").selectOption("");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const savedButtonText = String(button.props.text ?? button.props.label ?? "Button");
    await pageView.getByRole("button", { name: "content", exact: true }).click();
    const previewTextField = pageView.getByLabel("Text / Label");
    await previewTextField.fill("Unsaved Live Preview value");
    await pageView.getByRole("button", { name: "Full Preview", exact: true }).click();
    assert((await pageView.locator(".building-canvas-meta").innerText()).includes("FULL PREVIEW · SAVED DRAFT"), "Full Preview must identify itself as the saved Draft view.");
    assert((await pageView.locator(`[data-building-node-id="${previewButtonId}"]`).innerText()).includes(savedButtonText), "Full Preview must not display unsaved editor changes.");
    await pageView.getByRole("button", { name: "Live Preview", exact: true }).click();
    assert((await pageView.locator(".building-canvas-meta").innerText()).includes("LIVE PREVIEW · CURRENT EDITS"), "Live Preview must identify itself as the current editor view.");
    assert((await pageView.locator(`[data-building-node-id="${previewButtonId}"]`).innerText()).includes("Unsaved Live Preview value"), "Live Preview must reflect unsaved editor changes.");
    await pageView.locator(".building-editor-toolbar").getByRole("button", { name: "Edit", exact: true }).click();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(findNode(savedContent?.root, node => node.id === previewButtonId)?.props.text === "Unsaved Live Preview value", "Returning from Preview and saving must persist the current editor content.");

    const buttonBeforeNudge = findNode(savedContent?.root, node => node.type === "Button");
    assert(buttonBeforeNudge, "Saved Button must be available for keyboard nudge acceptance.");
    const buttonInitialX = Number(buttonBeforeNudge.props.offsetX) || 0;
    const buttonInitialY = Number(buttonBeforeNudge.props.offsetY) || 0;
    await pageView.locator(".building-canvas-meta").click();
    await pageView.keyboard.press("ArrowRight");
    await pageView.keyboard.press("Shift+ArrowDown");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const nudgedButton = findNode(savedContent?.root, node => node.type === "Button");
    assert(Math.abs((Number(nudgedButton?.props.offsetX) || 0) - buttonInitialX - 1) <= 1 && Math.abs((Number(nudgedButton?.props.offsetY) || 0) - buttonInitialY - 10) <= 1, "Keyboard nudge did not apply the 1px / 10px steps.");
    await pageView.locator(".building-canvas-meta").click();
    await pageView.keyboard.press("Control+z");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(Math.abs((Number(findNode(savedContent?.root, node => node.type === "Button")?.props.offsetY) || 0) - buttonInitialY) <= 1, "Ctrl/Cmd+Z must undo the most recent design mutation.");
    await pageView.keyboard.press("Control+y");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(Math.abs((Number(findNode(savedContent?.root, node => node.type === "Button")?.props.offsetY) || 0) - buttonInitialY - 10) <= 1, "Ctrl/Cmd+Y must redo the most recently undone mutation.");
    await pageView.keyboard.press("Control+z");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(Math.abs((Number(findNode(savedContent?.root, node => node.type === "Button")?.props.offsetY) || 0) - buttonInitialY) <= 1, "A second Undo must move to the prior history snapshot.");
    await pageView.keyboard.press("Control+Shift+z");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(Math.abs((Number(findNode(savedContent?.root, node => node.type === "Button")?.props.offsetY) || 0) - buttonInitialY - 10) <= 1, "Ctrl/Cmd+Shift+Z must redo the most recently undone mutation.");

    
    const layerRows = pageView.locator(".building-canvas-area [data-building-node-id]");
    const buttonNodeId = findNode(savedContent?.root, node => node.type === "Button")?.id;
    assert(buttonNodeId, "Saved Button must remain available in the Layers tree.");
    const buttonLayer = pageView.locator(`[data-building-node-id="${buttonNodeId}"]`);
    await buttonLayer.click();
    await pageView.keyboard.press("ArrowRight");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const layerNudged = savedContent?.root?.children?.find(node => node.type === "Button");
    assert(Math.abs((Number(layerNudged?.props.offsetX) || 0) - buttonInitialX - 2) <= 1, "Arrow shortcut did not run while a Layers row button had focus.");
    await buttonLayer.click();
    await pageView.keyboard.press("Control+z");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(Math.abs((Number(savedContent?.root?.children?.find(node => node.type === "Button")?.props.offsetX) || 0) - buttonInitialX - 1) <= 1, "Undo shortcut did not run while a Layers row button had focus.");
    await buttonLayer.click();
    await pageView.keyboard.press("Delete");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(!savedContent?.root?.children?.some(node => node.type === "Button"), "Delete shortcut did not run while a Layers row button had focus.");
    await pageView.keyboard.press("Control+z");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent?.root?.children?.some(node => node.type === "Button"), "Undo did not restore the Component deleted from Layers.");
    assert(await buttonLayer.locator(":scope > .building-resize-handles").count() === 1, "Undo must restore the pre-delete Component selection.");
    await pageView.keyboard.press("Control+y");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(!savedContent?.root?.children?.some(node => node.type === "Button"), "Ctrl/Cmd+Y must redo the deletion.");
    await pageView.keyboard.press("Control+z");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(await buttonLayer.locator(":scope > .building-resize-handles").count() === 1, "Undo must restore the deleted Component and its selection.");

    // A save that completes after a newer local edit must not mark that newer edit as saved.
    await pageView.getByRole("button", { name: "content", exact: true }).click();
    const textField = pageView.getByLabel("Text / Label");
    saveDelayMs = 1200;
    await textField.fill("Intermediate save snapshot");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/Saving/).first().waitFor();
    await textField.fill("Latest persisted value");
    await pageView.getByText(/^Saved/).first().waitFor({ timeout: 12000 });
    assert(findNode(savedContent?.root, node => node.type === "Button")?.props.text === "Latest persisted value", "A save response must not clear dirty state or overwrite edits made while the request was in flight.");
    // Restore the registered Data Binding after the visual preview isolation check so
    // the complete metadata tree is still present in the final reload round-trip.
    await pageView.getByRole("button", { name: "interactions", exact: true }).click();
    await pageView.getByLabel("Text Data Binding").selectOption("D001");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(findNode(savedContent?.root, node => node.type === "Button")?.bindings?.some(binding => binding.bindingId === "D001"),
      "Restoring Data Binding after preview must persist D001 before reload.");

    await pageView.getByRole("button", { name: "content", exact: true }).click();

    saveDelayMs = 0;

    // Three transient failures must leave the last confirmed server Draft intact and local work recoverable.
    failNextSaves = 3;
    await textField.fill("Recoverable after save failure");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/Save Failed/).first().waitFor({ timeout: 12000 });
    assert(findNode(savedContent?.root, node => node.type === "Button")?.props.text === "Latest persisted value", "A failed save must preserve the last server-confirmed Draft.");
    const recoveryAfterFailure = await pageView.evaluate(key => localStorage.getItem(key), `lexigraph:building-draft:${pageId}`);
    assert(recoveryAfterFailure?.includes("Recoverable after save failure"), "A failed save must preserve the latest local recovery copy.");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(findNode(savedContent?.root, node => node.type === "Button")?.props.text === "Recoverable after save failure", "Explicit retry must persist the retained local work.");

    // A stale revision must be rejected without overwriting the newer server Draft.
    conflictNextSave = true;
    await textField.fill("Local work after revision conflict");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/Conflict/).first().waitFor();
    assert(findNode(savedContent?.root, node => node.type === "Button")?.props.text === "Recoverable after save failure", "A revision conflict must not overwrite the server Draft.");
    assert(await pageView.getByText("Both the server Draft and local work are preserved. Choose explicitly; neither side will be overwritten automatically.").count() === 1, "Conflict must expose explicit non-destructive recovery choices.");
    await pageView.getByRole("button", { name: "Reload server Draft" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(findNode(draft.content.root, node => node.type === "Button")?.props.text === "Recoverable after save failure", "Reload server Draft must restore the last confirmed server content.");

    // Offline edits remain in local recovery and synchronize automatically after reconnect.
    const offlineButtonId = findNode(savedContent.root, node => node.type === "Button").id;
    await pageView.locator(`[data-building-node-id="${offlineButtonId}"]`).click();
    await pageView.getByRole("button", { name: "content", exact: true }).click();
    const offlineTextField = pageView.getByLabel("Text / Label");
    await pageView.context().setOffline(true);
    await offlineTextField.fill("Recovered after reconnect");
    await pageView.getByText(/^Offline/).waitFor();
    const offlineRecovery = await pageView.evaluate(key => localStorage.getItem(key), `lexigraph:building-draft:${pageId}`);
    assert(offlineRecovery?.includes("Recovered after reconnect"), "Offline edit must be written to local recovery.");
    const offlineRevision = draft.revision;
    await pageView.context().setOffline(false);
    // Trigger the online listener explicitly after Chromium reports the restored network.
    await pageView.evaluate(() => window.dispatchEvent(new Event("online")));
    await pageView.waitForFunction((previousRevision) => {
      const status = document.querySelector(".building-editor-toolbar strong small")?.textContent ?? "";
      const revision = Number(status.match(/r(\d+)/)?.[1] ?? 0);
      return status.startsWith("Saved") && revision > previousRevision;
    }, offlineRevision, { timeout: 12000 });
    assert(draft.revision > offlineRevision &&
      findNode(savedContent?.root, node => node.type === "Button")?.props.text === "Recovered after reconnect",
      "Returning online must automatically synchronize the retained local edit.");
    const remainingRecovery = await pageView.evaluate(key => localStorage.getItem(key), `lexigraph:building-draft:${pageId}`);
    assert(remainingRecovery === null, "Successful online recovery must clear the local recovery snapshot.");

    await pageView.getByRole("button", { name: "Version History" }).click();
    await pageView.getByRole("heading", { name: /Version History/ }).click();
    await pageView.keyboard.press("Delete");
    assert(savedContent?.root?.children?.some(node => node.type === "Button"), "Delete shortcut leaked through the Version History dialog.");
    await pageView.getByRole("button", { name: "Close" }).click();

    // Seed persisted metadata and invalid Page targets in the server Draft fixture before
    // the editor is loaded again. The PUT mock must never manufacture these values.
    const seededDraftContent = structuredClone(draft.content);
    const seededButton = findNode(seededDraftContent.root, node => node.type === "Button");
    assert(seededButton, "A Button must exist before metadata round-trip seeding.");
    seededButton.stateConfig = { builtIn: { Normal: { color: "#172238" }, Hover: { color: "#243b63" } } };
    seededButton.responsiveProps = { tablet: { offsetX: 20, width: "80%" }, mobile: { offsetX: 4, width: "100%" } };
    seededButton.action = { id: "A001", input: { slug: unpublishedTarget.slug } };
    const seededLinkId = "00000000-0000-4000-8000-000000000991";
    const seededIconId = "00000000-0000-4000-8000-000000000992";
    seededDraftContent.root.children.push(
      {
        id: seededLinkId,
        type: "Link",
        props: { text: "Invalid Page Link", targetSlug: unpublishedTarget.slug },
        children: [],
      },
      {
        id: seededIconId,
        type: "Icon",
        props: {},
        children: [],
      },
    );
    draft = { revision: draft.revision + 1, content: structuredClone(seededDraftContent) };
    page = { ...page, draft };
    savedContent = structuredClone(seededDraftContent);
    const reloadBaselineContent = structuredClone(seededDraftContent);

    await pageView.getByRole("button", { name: "Exit", exact: true }).click();
    await pageView.waitForURL(/\/admin\/custom-configuration\/building-mode$/);
    assert(await pageView.locator(".sidebar").isVisible(), "Exit must restore the application Navigation Bar.");
    await pageView.locator(".building-mode-subnav > button").nth(1).click();
    await pageView.getByRole("heading", { name: "Drafts & Pages" }).waitFor();

    // Force a fresh browser authentication state, reload the actual Draft route,
    // then sign in again and navigate to Drafts before reopening the server Draft.
    await pageView.evaluate(() => localStorage.clear());
    await pageView.reload();
    await pageView.goto(base, { waitUntil: "domcontentloaded" });
    await pageView.getByRole("heading", { name: "Welcome back." }).waitFor();
    await pageView.getByLabel("Username").fill("owner");
    await pageView.getByLabel("Password").fill("test-password");
    await pageView.getByRole("button", { name: /Sign in/ }).click();
    await pageView.getByRole("button", { name: "Admin", exact: true }).waitFor();
    await pageView.getByRole("button", { name: "Admin", exact: true }).click();
    await pageView.getByRole("button", { name: "Custom Configuration", exact: true }).click();
    await pageView.getByRole("button", { name: /Building Mode/ }).click();
    await pageView.locator(".building-mode-subnav").waitFor();
    await pageView.locator(".building-mode-subnav > button").nth(1).click();
    await pageView.getByRole("heading", { name: "Drafts & Pages" }).waitFor();
    await pageView.getByRole("button", { name: /Browser Test Page/ }).click();
    await pageView.locator(".building-editor-fullscreen").waitFor();
    assert((await pageView.locator(".building-editor-toolbar strong").textContent())?.includes("Browser Test Page"), "Reopening the Draft after a full page reload must restore the same Page.");
    for (const type of ["Text", "Button", "Link"]) {
      const restored = findNode(reloadBaselineContent.root, node => node.type === type);
      assert(restored && await pageView.locator(`.building-canvas-area [data-building-node-id="${restored.id}"]`).count() === 1,
        `Saved Draft ${type} Component must be restored from the server after reload and reopening.`);
    }

    const baselineAfterReload = reloadBaselineContent;
    const reopenedButton = findNode(baselineAfterReload.root, node => node.type === "Button");
    assert(reopenedButton?.action?.id === "A001" && reopenedButton.bindings?.some(binding => binding.bindingId === "D001"),
      "Reloaded Draft must retain registered Action and Data Binding metadata.");
    assert(reopenedButton?.stateConfig?.builtIn?.Normal?.color === "#172238" &&
      reopenedButton?.stateConfig?.builtIn?.Hover?.color === "#243b63" &&
      reopenedButton.responsiveProps?.tablet?.offsetX === 20 &&
      reopenedButton.responsiveProps?.tablet?.width === "80%" &&
      reopenedButton.responsiveProps?.mobile?.offsetX === 4 &&
      reopenedButton.responsiveProps?.mobile?.width === "100%",
      "Reloaded Draft must retain State and complete Tablet/Mobile responsive metadata.");

    // Change exactly one property after reload. The complete PUT body must equal the
    // pre-edit Draft snapshot except for that one property.
    await pageView.locator(`[data-building-node-id="${reopenedButton.id}"]`).click();
    await pageView.getByRole("button", { name: "content", exact: true }).click();
    const reloadTextField = pageView.getByLabel("Text / Label");
    await reloadTextField.fill("Verified after real reload");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const expectedAfterSingleEdit = structuredClone(baselineAfterReload);
    const expectedButton = findNode(expectedAfterSingleEdit.root, node => node.id === reopenedButton.id);
    assert(expectedButton, "Expected Button must remain present in the Draft snapshot.");
    expectedButton.props.text = "Verified after real reload";
    assert(JSON.stringify(lastPutContent) === JSON.stringify(expectedAfterSingleEdit),
      "After a real page reload, saving one edited property must preserve the entire Draft tree and all metadata; only that property may differ.");

    // Consolidated validation must retain the required-field regression alongside
    // unpublished/missing Page destinations, and focus each exact affected control.
    await pageView.getByText("Validation errors (3)", { exact: true }).waitFor();
    const publishButton = pageView.getByRole("button", { name: "Publish globally" });
    assert(await publishButton.isDisabled(), "Critical validation issues must block Publish.");

    const iconNameIssue = pageView.locator(".building-validation-summary button").filter({ hasText: "Icon requires name." });
    await iconNameIssue.click();
    const iconNameControl = pageView.locator('[data-building-property="name"]');
    await pageView.waitForFunction(() => {
      const control = document.querySelector('[data-building-property="name"]');
      return control !== null && control === document.activeElement;
    });
    assert(await iconNameControl.evaluate(element => element === document.activeElement),
      "Selecting the required Icon.name validation item must focus its exact property control.");
    await iconNameControl.fill("star");
    await pageView.getByText("Validation errors (2)", { exact: true }).waitFor();

    const linkTargetIssue = pageView.locator(".building-validation-summary button").filter({ hasText: "Page Link target" });
    await linkTargetIssue.click();
    const linkTargetControl = pageView.locator('[data-building-property="targetSlug"]');
    await pageView.waitForFunction(() => {
      const control = document.querySelector('[data-building-property="targetSlug"]');
      return control !== null && control === document.activeElement;
    });
    assert(await linkTargetControl.evaluate(element => element === document.activeElement),
      "Selecting the Page Link validation item must focus its exact target control.");

    const actionTargetIssue = pageView.locator(".building-validation-summary button").filter({ hasText: "Action A001" });
    await actionTargetIssue.click();
    const actionTargetControl = pageView.locator('[data-building-property="actionTarget"]');
    await pageView.waitForFunction(() => {
      const control = document.querySelector('[data-building-property="actionTarget"]');
      return control !== null && control === document.activeElement;
    });
    assert(await actionTargetControl.evaluate(element => element === document.activeElement),
      "Selecting the Action A001 validation item must focus its exact Published Page control.");

    await actionTargetControl.selectOption(targetSlug);
    await linkTargetIssue.click();
    await linkTargetControl.selectOption(targetSlug);
    await pageView.getByText("Validation errors (2)", { exact: true }).waitFor({ state: "detached" });
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(!(await publishButton.isDisabled()), "Publish must become available after both invalid Page destinations are corrected.");
    await pageView.getByRole("button", { name: "Exit", exact: true }).click();
    await pageView.waitForURL(/\/admin\/custom-configuration\/building-mode$/);
    assert(await pageView.evaluate(() => !!document.elementFromPoint(10, 100)?.closest(".sidebar")),
      "Exit after Page destination validation must restore the Navigation Bar.");

    // Building Mode is a child route outside the Admin navigation group. Re-expand Admin before selecting its Custom Configuration child.
    await pageView.getByRole("button", { name: "Admin", exact: true }).click();
    await pageView.getByRole("button", { name: "Custom Configuration", exact: true }).click();
    await pageView.getByRole("heading", { name: "Custom Configuration" }).waitFor();
    await pageView.getByRole("button", { name: "Sign out", exact: true }).click();
    mockRole = "USER";
    await pageView.getByLabel("Username").fill("member");
    await pageView.getByLabel("Password").fill("test-password");
    await pageView.getByRole("button", { name: /Sign in/ }).click();
    await pageView.locator(".profile-chip small").getByText("USER", { exact: true }).waitFor();
    assert(await pageView.getByRole("button", { name: "Admin", exact: true }).count() === 0, "Ordinary USER accounts must not see Admin navigation or the Edit Mode settings destination.");
    assert(await pageView.getByRole("button", { name: "Edit", exact: true }).count() === 0, "Ordinary USER accounts must never see Page Edit buttons.");
    assert(await pageView.locator(".page-edit-entry-point").count() === 0, "Ordinary USER accounts must not receive Page Edit entry point containers.");
    console.log("✓ Global Edit Mode defaults OFF, persists across navigation, hides all Page buttons when OFF, and remains invisible to USER accounts.");

    console.log("✓ Chromium Building Mode: Phase 4 required Icon.name validation, Page Link/A001 target validation, offline→online recovery, Layers drag/drop persistence, full Draft-tree reload equality and Live/Full Preview isolation; Phase 3 responsive viewports, Undo/Redo, concurrent-save safety, failed-save recovery and revision conflicts; Phase 1/2 editor acceptance.");
  } finally {
    await browser.close();
  }
}
try { await main(); } catch (error) { console.error(error); console.error(log); process.exitCode = 1; } finally { preview.kill("SIGTERM"); await delay(300); }
