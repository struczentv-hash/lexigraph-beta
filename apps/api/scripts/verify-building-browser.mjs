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
const applicationVocabularyContent = { schemaVersion: 1, root: { id: "root", type: "Section", props: { padding: "24px" }, children: [{ id: "vocabulary-shell-title", type: "Text", props: { text: "Vocabulary Shell" }, children: [] }, { id: "vocabulary-runtime", type: "ApplicationRegion", props: { regionKey: "VOCABULARY" }, children: [] }] } };
const applicationGraphContent = { schemaVersion: 1, root: { id: "root", type: "Section", props: { padding: "24px" }, children: [{ id: "graph-runtime", type: "ApplicationRegion", props: { regionKey: "GRAPH" }, children: [] }] } };
const applicationVocabularyDraft = { id: "00000000-0000-4000-8000-000000000231", pageId: applicationVocabularyPageId, revision: 1, content: structuredClone(applicationVocabularyContent) };
const applicationGraphDraft = { id: "00000000-0000-4000-8000-000000000232", pageId: applicationGraphPageId, revision: 1, content: applicationGraphContent };
const applicationVocabularyPage = { id: applicationVocabularyPageId, title: "Application Vocabulary Page", slug: "application-vocabulary-page", exposure: "UNLISTED", activeVersionNumber: 1, applicationPageKey: null, draft: applicationVocabularyDraft };
const applicationGraphPage = { id: applicationGraphPageId, title: "Application Graph Page", slug: "application-graph-page", exposure: "UNLISTED", activeVersionNumber: 1, applicationPageKey: null, draft: applicationGraphDraft };
let applicationBindings = [{ key: "VOCABULARY", page: null }, { key: "GRAPH", page: null }];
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
const types = ["Section","Container","Column","Row","Grid","Stack","Spacer","Text","Heading","Image","Icon","Divider","Badge","Link","Button","Input","Select","Empty State","Error State","ApplicationRegion"];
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
      if (path === "/api/workspaces") return json(route, 200, []);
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
    const hiddenUiToggle = pageView.locator(".edit-mode-menu input[type=checkbox]");
    const hiddenUiLabel = pageView.locator(".edit-mode-menu label");
    await pageView.locator(".edit-mode-menu summary").click();
    await hiddenUiLabel.waitFor();
    assert(!(await hiddenUiToggle.isChecked()), "Global Hidden UI must default to OFF after sign-in.");
    await hiddenUiLabel.click();
    await pageView.getByRole("button", { name: "Từ vựng", exact: true }).click();
    assert(await hiddenUiToggle.isChecked(), "Global Hidden UI state must survive navigation between application Pages.");
    await pageView.getByRole("button", { name: "Contextual Edit Page", exact: true }).waitFor();
    await pageView.getByRole("button", { name: "Contextual Edit Page", exact: true }).click();
    await pageView.getByRole("button", { name: "Edit Page", exact: true }).waitFor();
    const editButton = pageView.getByRole("button", { name: "Edit Page", exact: true });
    const desktopControl = await editButton.evaluate(element => {
      const rect = element.getBoundingClientRect();
      return { position: getComputedStyle(element).position, right: rect.right, width: rect.width, viewport: window.innerWidth };
    });
    assert(desktopControl.position !== "fixed" && desktopControl.width > 0 && desktopControl.right <= desktopControl.viewport,
      "Desktop Edit Page control must remain in document flow and within the viewport.");
    await pageView.setViewportSize({ width: 390, height: 844 });
    const mobileControl = await editButton.evaluate(element => {
      const rect = element.getBoundingClientRect();
      return { position: getComputedStyle(element).position, right: rect.right, width: rect.width, viewport: window.innerWidth };
    });
    assert(mobileControl.position !== "fixed" && mobileControl.width > 0 && mobileControl.right <= mobileControl.viewport,
      "Mobile Edit Page control must remain in document flow and within the viewport.");
    await pageView.setViewportSize({ width: 1280, height: 900 });
    await editButton.click();
    await pageView.waitForURL(/\/admin\/custom-configuration\/building-mode\/edit\?pageId=/);
    await pageView.locator(".building-editor").waitFor();
    assert((await pageView.locator(".building-editor-toolbar strong").textContent())?.includes("Contextual Edit Page"),
      "Contextual Edit Page must open the exact Page Draft in the shared editor.");
    assert(pageView.url().includes(contextualPageId), "Contextual Edit Page route must retain the exact Page UUID.");
    await pageView.getByRole("button", { name: "Exit", exact: true }).click();
    await pageView.waitForURL(/\/admin\/custom-configuration\/building-mode\/drafts$/);
    await pageView.getByRole("heading", { name: "Application Page Adapters", exact: true }).waitFor();
    await pageView.getByText("Not bound — the original React workspace remains active.", { exact: true }).first().waitFor();
    await pageView.evaluate(() => { window.history.pushState({}, "", "/vocabulary"); window.dispatchEvent(new PopStateEvent("popstate")); });
    await pageView.getByRole("button", { name: "Contextual Edit Page", exact: true }).waitFor();
    await pageView.getByRole("button", { name: "Contextual Edit Page", exact: true }).click();
    await pageView.getByRole("button", { name: "Edit Page", exact: true }).waitFor();
    await hiddenUiLabel.click();
    assert(!(await hiddenUiToggle.isChecked()), "Global Hidden UI must switch OFF when its visible label is clicked.");
    await pageView.getByRole("button", { name: "Contextual Edit Page", exact: true }).click();
    assert(await pageView.getByRole("button", { name: "Edit Page", exact: true }).count() === 0,
      "Turning global Hidden UI OFF must hide the Page-specific edit entry point.");
    await hiddenUiLabel.click();
    assert(await hiddenUiToggle.isChecked(), "Global Hidden UI must switch ON when its visible label is clicked.");
    await pageView.getByRole("button", { name: "Contextual Edit Page", exact: true }).click();
    await pageView.getByRole("button", { name: "Edit Page", exact: true }).waitFor();

    rejectContextualEditMode = true;
    await pageView.getByRole("button", { name: "Contextual Edit Page", exact: true }).click();
    await pageView.getByText("Edit Page is unavailable for this Page.", { exact: true }).waitFor();
    await pageView.getByText("Page Link target must reference an already-published Page Link destination.", { exact: true }).waitFor();
    await pageView.getByRole("button", { name: "Open Drafts & Pages to fix", exact: true }).click();
    await pageView.waitForURL(/\/admin\/custom-configuration\/building-mode\/drafts$/);
    await pageView.getByRole("heading", { name: "Drafts & Pages" }).waitFor();
    const adapterPanel = pageView.locator(".application-page-bindings");
    await adapterPanel.getByRole("heading", { name: "Application Page Adapters" }).waitFor();
    const vocabularyBindingSelect = adapterPanel.getByLabel("Published Page").nth(0);
    await vocabularyBindingSelect.locator(`option[value="${applicationVocabularyPageId}"]`).waitFor({ state: "attached" });
    await vocabularyBindingSelect.locator(`option[value="${applicationGraphPageId}"]`).waitFor({ state: "attached" });
    const bindingOptionValues = await vocabularyBindingSelect.locator("option").evaluateAll(options => options.map(option => option.value));
    assert(bindingOptionValues.includes(applicationVocabularyPageId) && bindingOptionValues.includes(applicationGraphPageId), "Existing Vocabulary and Graph Pages with Drafts must be selectable.");
    await adapterPanel.getByLabel("Published Page").nth(0).selectOption(applicationVocabularyPageId);
    await adapterPanel.getByRole("button", { name: "Bind Page" }).nth(0).click();
    await adapterPanel.getByText(/Currently bound to Application Vocabulary Page/).waitFor();
    await pageView.evaluate(() => { window.history.pushState({}, "", "/vocabulary"); window.dispatchEvent(new PopStateEvent("popstate")); });
    await pageView.getByRole("button", { name: "Edit Page", exact: true }).waitFor();
    await pageView.getByText("Vocabulary workspace is loading.", { exact: true }).waitFor();
    await pageView.getByRole("button", { name: "Edit Page", exact: true }).click();
    await pageView.waitForURL(new RegExp("/admin/custom-configuration/building-mode/edit\\?pageId=" + applicationVocabularyPageId));
    await pageView.getByText("Protected application region · VOCABULARY", { exact: true }).waitFor();
    await pageView.locator('[data-building-layer-node-id="vocabulary-shell-title"]').click();
    await pageView.locator('[data-building-property="text"]').fill("Vocabulary Draft Only");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(applicationVocabularyDraft.content.root.children[0].props.text === "Vocabulary Draft Only", "Application Page edits must save to the existing Draft.");
    assert(applicationVocabularyContent.root.children[0].props.text === "Vocabulary Shell", "Saving an application Page Draft must not mutate its active Published Version.");
    assert((await pageView.locator(".building-editor-toolbar strong").textContent())?.includes("Application Vocabulary Page"),
      "Vocabulary must open its exact bound Page Draft without a Navigation Trigger.");
    await pageView.getByRole("button", { name: "Exit", exact: true }).click();
    await pageView.waitForURL(new RegExp("/admin/custom-configuration/building-mode/drafts$"));
    await pageView.evaluate(() => { window.history.pushState({}, "", "/vocabulary"); window.dispatchEvent(new PopStateEvent("popstate")); });
    await pageView.getByText("Vocabulary Shell", { exact: true }).waitFor();
    assert(!(await pageView.getByText("Vocabulary Draft Only", { exact: true }).count()), "The normal Vocabulary renderer must continue using the unchanged Published Version until Publish.");
    await pageView.getByRole("button", { name: "Edit Page", exact: true }).waitFor();
    await pageView.getByRole("button", { name: "Admin" }).click();
    await pageView.getByRole("button", { name: "Custom Configuration" }).click();
    await pageView.getByRole("button", { name: /Building Mode/ }).click();
    await pageView.getByRole("button", { name: /Manage existing Drafts/ }).click();
    await pageView.getByRole("heading", { name: "Drafts & Pages" }).waitFor();
    await adapterPanel.getByLabel("Published Page").nth(1).selectOption(applicationGraphPageId);
    await adapterPanel.getByRole("button", { name: "Bind Page" }).nth(1).click();
    await adapterPanel.getByText(/Currently bound to Application Graph Page/).waitFor();
    await pageView.evaluate(() => { window.history.pushState({}, "", "/graph"); window.dispatchEvent(new PopStateEvent("popstate")); });
    await pageView.getByText("Graph workspace is loading.", { exact: true }).waitFor();
    const graphThemeCheck = await pageView.evaluate(() => {
      document.documentElement.dataset.theme = "dark";
      const root = Array.from(document.querySelectorAll(".workspace-main main")).at(-1);
      if (!root) return null;
      const section = root.querySelector("section");
      const probe = document.createElement("span"); probe.style.color = "var(--color-text-primary, #172238)"; root.append(probe); const expectedColor = getComputedStyle(probe).color; probe.remove();
      return {
        color: getComputedStyle(root).color,
        expectedColor,
        sectionBackground: section ? getComputedStyle(section).backgroundColor : null,
        transformedAncestor: (() => {
          let current = root.parentElement;
          while (current && !current.classList.contains("workspace-main")) {
            if (getComputedStyle(current).transform !== "none") return true;
            current = current.parentElement;
          }
          return false;
        })(),
      };
    });
    assert(graphThemeCheck && graphThemeCheck.expectedColor && graphThemeCheck.color === graphThemeCheck.expectedColor,
      "The bound Graph Page must use the active dark-theme text color.");
    assert(graphThemeCheck.sectionBackground === "rgba(0, 0, 0, 0)", "The bound Graph Page default Section must not force a white surface in dark mode.");
    assert(!graphThemeCheck.transformedAncestor, "The bound Graph ApplicationRegion must not be trapped in a transformed ancestor.");
    await pageView.evaluate(() => { document.documentElement.dataset.theme = "light"; });
    await pageView.getByRole("button", { name: "Edit Page", exact: true }).waitFor();
    forceGraphEditModeRefresh = true;
    await pageView.getByRole("button", { name: "Edit Page", exact: true }).click();
    await graphEditModeRetryStarted;
    assert(await pageView.getByText("Graph workspace is loading.", { exact: true }).isVisible(), "The bound Graph Application Page must remain mounted while its API client refreshes the access token.");
    assert(await pageView.getByRole("button", { name: "Edit Page", exact: true }).isVisible(), "Token refresh must not replace the bound Graph Page with a loading screen.");
    releaseGraphEditModeRetry();
    await pageView.waitForURL(new RegExp("/admin/custom-configuration/building-mode/edit\\?pageId=" + applicationGraphPageId));
    await pageView.getByText("Protected application region · GRAPH", { exact: true }).waitFor();
    assert((await pageView.locator(".building-editor-toolbar strong").textContent())?.includes("Application Graph Page"),
      "Graph must open its exact bound Page Draft without a Navigation Trigger.");
    await pageView.getByRole("button", { name: "Exit", exact: true }).click();
    await pageView.waitForURL(new RegExp("/admin/custom-configuration/building-mode/drafts$"));
    await pageView.evaluate(() => { window.history.pushState({}, "", "/graph"); window.dispatchEvent(new PopStateEvent("popstate")); });
    await pageView.getByText("Graph workspace is loading.", { exact: true }).waitFor();
    await pageView.getByRole("button", { name: "Edit Page", exact: true }).waitFor();
    await hiddenUiLabel.click();
    assert(!(await hiddenUiToggle.isChecked()), "Global Hidden UI OFF must hide the Graph adapter entry point.");
    assert(await pageView.getByRole("button", { name: "Edit Page", exact: true }).count() === 0, "Graph edit entry point must be hidden while the global toggle is OFF.");
    await hiddenUiLabel.click();
    await pageView.getByRole("button", { name: "Edit Page", exact: true }).waitFor();
    await pageView.setViewportSize({ width: 390, height: 844 });
    const mobileEditEntry = await pageView.getByRole("button", { name: "Edit Page", exact: true }).boundingBox();
    assert(mobileEditEntry && mobileEditEntry.x >= 0 && mobileEditEntry.x + mobileEditEntry.width <= 390, "The global Hidden UI entry point must remain visible and in-flow on mobile.");
    await pageView.setViewportSize({ width: 1440, height: 900 });
    console.log("✓ Admin contextual Edit Page opens exact Draft; desktop/mobile in-flow control and eligibility diagnostics route to Drafts & Pages");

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
    await pageView.setViewportSize({ width: 900, height: 900 });
    assert(await editorBody.getAttribute("data-active-panel") === "canvas", "Compact editor must begin with the Canvas visible and side panels closed.");
    assert(!(await pageView.locator(".building-editor-sidebar").isVisible()) && !(await pageView.locator(".building-editor-properties").isVisible()), "Compact editor must not show both side panels at once.");
    await pageView.getByRole("button", { name: "Layers / Components" }).click();
    assert(await pageView.locator(".building-editor-sidebar").isVisible() && !(await pageView.locator(".building-editor-properties").isVisible()), "Compact editor must dock only the Layers/Components panel.");
    await pageView.getByRole("button", { name: "Properties", exact: true }).click();
    assert(await pageView.locator(".building-editor-properties").isVisible() && !(await pageView.locator(".building-editor-sidebar").isVisible()), "Compact editor must dock only the Properties panel.");
    await pageView.setViewportSize({ width: 390, height: 844 });
    await pageView.getByRole("button", { name: "Layers / Components" }).click();
    assert(await pageView.locator(".building-editor-sidebar").isVisible(), "Mobile editor must open Layers/Components as an overlay.");
    assert(await pageView.locator(".building-editor-sidebar").evaluate(element => getComputedStyle(element).position) === "absolute", "Mobile Layers/Components must overlay the Canvas instead of stacking below it.");
    await pageView.getByRole("button", { name: "Properties", exact: true }).click();
    assert(await pageView.locator(".building-editor-properties").isVisible() && !(await pageView.locator(".building-editor-sidebar").isVisible()), "Mobile editor must keep the Properties overlay mutually exclusive.");
    await pageView.getByRole("button", { name: "Properties", exact: true }).click();
    assert(await editorBody.getAttribute("data-active-panel") === "canvas", "Closing a mobile panel must return to the same Canvas.");
    assert(await pageView.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "Mobile Building Mode must not introduce page-level horizontal overflow.");
    await pageView.setViewportSize({ width: 1440, height: 900 });
    assert(await pageView.locator(".building-editor-sidebar").isVisible() && await pageView.locator(".building-editor-properties").isVisible(), "Wide editor must show both side panels alongside the Canvas.");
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

    await pageView.getByRole("button", { name: "Components", exact: true }).click();
    await pageView.getByRole("button", { name: "Text", exact: true }).click();
    await pageView.getByRole("button", { name: "Components", exact: true }).click();
    await pageView.getByRole("button", { name: "Text", exact: true }).click();
    const layerButtons = pageView.locator(".building-layer-tree > button");
    const canvasText = pageView.locator('[data-building-node-id]').filter({ hasText: "Text" }).last();
    const beforeDrag = await canvasText.boundingBox();
    assert(beforeDrag, "Inserted Canvas Component must be measurable for pointer-drag acceptance.");
    await pageView.mouse.move(beforeDrag.x + beforeDrag.width / 2, beforeDrag.y + beforeDrag.height / 2);
    await pageView.mouse.down();
    await pageView.mouse.move(beforeDrag.x + beforeDrag.width / 2 + 36, beforeDrag.y + beforeDrag.height / 2 + 24, { steps: 4 });
    await pageView.mouse.up();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent?.root?.children?.some(node => Number(node.props.offsetX) === 36 && Number(node.props.offsetY) === 24), "Direct Canvas drag must persist the Component's new X/Y position.");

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


    await layerButtons.nth(1).click();
    await layerButtons.nth(2).click({ modifiers: ["Control"] });
    await pageView.getByText("2 Components", { exact: true }).waitFor();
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
    await secondCanvasNode.click({ modifiers: ["Shift"] });
    await pageView.getByText("2 Components", { exact: true }).waitFor();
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
    for (const id of multiIds) {
      const before = beforeOffsets.get(id), after = movedSelection.get(id);
      assert(before && Number(after?.props.offsetX) === before.x + 18 && Number(after?.props.offsetY) === before.y + 12, "Canvas dragging one selected Component must move every selected sibling by the same delta.");

    }

    await pageView.getByRole("button", { name: "advanced", exact: true }).click();
    await pageView.getByRole("button", { name: "Group in Container" }).click();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const grouped = savedContent.root.children.find(node => node.type === "Container");
    assert(grouped?.children.length === 2 && grouped.children.every(node => multiIds.includes(node.id)), "Grouping must wrap the selected siblings in one Container without replacing child IDs.");
    await pageView.getByRole("button", { name: "Undo" }).click();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent.root.children.length === 2, "Undo must restore the pre-group hierarchy in one transaction.");
    await pageView.getByRole("button", { name: "Redo" }).click();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent.root.children.some(node => node.type === "Container"), "Redo must restore the grouped Container.");
    await pageView.getByRole("button", { name: "Ungroup Container" }).click();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent.root.children.length === 2 && multiIds.every(id => savedContent.root.children.some(node => node.id === id)), "Ungroup must lift the original children into the same parent.");

    // Layers drag/drop must reorder the persisted Draft tree, not only the visible rows.
    const layerDragSourceId = savedContent.root.children[0].id;
    const layerDragTargetId = savedContent.root.children[1].id;
    await pageView.locator(`[data-building-layer-node-id="${layerDragSourceId}"]`).click();
    await pageView.locator(`[data-building-layer-node-id="${layerDragSourceId}"]`).dragTo(
      pageView.locator(`[data-building-layer-node-id="${layerDragTargetId}"]`),
    );
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent.root.children[0].id === layerDragTargetId && savedContent.root.children[1].id === layerDragSourceId,
      "Layers drag/drop must persist the new sibling order.");

    await pageView.locator(`[data-building-layer-node-id="${layerDragSourceId}"]`).click();
    await pageView.locator(`[data-building-layer-node-id="${layerDragTargetId}"]`).click({ modifiers: ["Control"] });
    await pageView.getByText("2 Components", { exact: true }).waitFor();

    await pageView.getByRole("button", { name: "Copy selection" }).click();
    await pageView.getByRole("button", { name: "Paste (2)" }).click();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent.root.children.length === 4, "Paste must add a copy of each selected hierarchy root.");
    const allIdsAfterPaste = savedContent.root.children.map(node => node.id);
    assert(new Set(allIdsAfterPaste).size === 4 && multiIds.every(id => allIdsAfterPaste.includes(id)), "Paste must generate unique IDs while preserving source Components.");

    await pageView.getByRole("button", { name: "Duplicate selection" }).click();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent.root.children.length === 6 && new Set(savedContent.root.children.map(node => node.id)).size === 6, "Multi-selection duplicate must clone every selected sibling with unique IDs.");
    await pageView.getByRole("button", { name: "Delete selection" }).last().click();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent.root.children.length === 4, "Multi-selection delete must remove all selected roots in one transaction.");

    await pageView.getByRole("button", { name: "Layers", exact: true }).click();
    const phase2Layers = pageView.locator(".building-layer-tree > button");
    await phase2Layers.nth(1).click();
    const hiddenNodeId = await phase2Layers.nth(1).getAttribute("data-building-layer-node-id");
    await pageView.getByRole("button", { name: "advanced", exact: true }).click();
    await pageView.getByRole("checkbox", { name: "Hidden", exact: true }).check();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const hiddenNode = savedContent.root.children.find(node => node.props.hidden === true);
    assert(hiddenNode && hiddenNode.id === hiddenNodeId, "Hidden must persist as a property while retaining the Component in the Draft.");
    await pageView.getByRole("button", { name: "Live Preview", exact: true }).click();
    assert(await pageView.locator(`[data-building-node-id="${hiddenNodeId}"]`).count() === 0, "Hidden Components must be omitted from Live Preview.");
    await pageView.getByRole("button", { name: "Edit", exact: true }).click();
    await pageView.getByRole("button", { name: "advanced", exact: true }).click();
    await pageView.getByRole("checkbox", { name: "Hidden", exact: true }).uncheck();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent.root.children.some(node => node.id === hiddenNodeId && node.props.hidden === false), "Restoring visibility must preserve the same Component identity.");

    await pageView.getByRole("button", { name: "Components", exact: true }).click();
    await pageView.getByRole("button", { name: "Row", exact: true }).click();
    await pageView.getByRole("button", { name: "layout", exact: true }).click();
    await pageView.getByLabel("Gap").fill("18px");
    await pageView.getByLabel("Align").selectOption("start");
    await pageView.getByRole("button", { name: "style", exact: true }).click();
    await pageView.getByLabel("Background").fill("#F1F5F9");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const configuredRow = savedContent.root.children.find(node => node.type === "Row");
    assert(configuredRow?.props.gap === "18px" && configuredRow.props.align === "start", "Schema-driven Layout properties must persist and drive Row spacing/alignment.");
    assert(configuredRow?.props.background === "#F1F5F9", "Schema-driven Appearance properties must persist for the Canvas renderer.");

    // Select the Page root before inserting Button so keyboard arrows test freeform
    // pixel nudging rather than the intentional sibling-reorder behavior inside a Row.
    await pageView.getByRole("button", { name: "Layers", exact: true }).click();
    await pageView.locator('[data-building-layer-node-id="root"]').click();
    await pageView.getByRole("button", { name: "Components", exact: true }).click();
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
    await pageView.getByRole("button", { name: "Edit", exact: true }).click();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(findNode(savedContent?.root, node => node.id === previewButtonId)?.props.text === "Unsaved Live Preview value", "Returning from Preview and saving must persist the current editor content.");

    await pageView.locator(".building-canvas-meta").click();
    await pageView.keyboard.press("ArrowRight");
    await pageView.keyboard.press("Shift+ArrowDown");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const nudgedButton = findNode(savedContent?.root, node => node.type === "Button");
    assert(nudgedButton?.props.offsetX === 1 && nudgedButton.props.offsetY === 10, "Keyboard nudge did not apply the 1px / 10px steps.");
    await pageView.locator(".building-canvas-meta").click();
    await pageView.keyboard.press("Control+z");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(findNode(savedContent?.root, node => node.type === "Button")?.props.offsetY === 0, "Ctrl/Cmd+Z must undo the most recent design mutation.");
    await pageView.keyboard.press("Control+y");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(findNode(savedContent?.root, node => node.type === "Button")?.props.offsetY === 10, "Ctrl/Cmd+Y must redo the most recently undone mutation.");
    await pageView.keyboard.press("Control+z");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(findNode(savedContent?.root, node => node.type === "Button")?.props.offsetY === 0, "A second Undo must move to the prior history snapshot.");
    await pageView.keyboard.press("Control+Shift+z");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(findNode(savedContent?.root, node => node.type === "Button")?.props.offsetY === 10, "Ctrl/Cmd+Shift+Z must redo the most recently undone mutation.");

    await pageView.getByRole("button", { name: "Layers", exact: true }).click();
    const layerRows = pageView.locator(".building-layer-tree > button");
    const buttonNodeId = findNode(savedContent?.root, node => node.type === "Button")?.id;
    assert(buttonNodeId, "Saved Button must remain available in the Layers tree.");
    const buttonLayer = pageView.locator(`[data-building-layer-node-id="${buttonNodeId}"]`);
    await buttonLayer.click();
    await pageView.keyboard.press("ArrowRight");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const layerNudged = savedContent?.root?.children?.find(node => node.type === "Button");
    assert(layerNudged?.props.offsetX === 2, "Arrow shortcut did not run while a Layers row button had focus.");
    await buttonLayer.click();
    await pageView.keyboard.press("Control+z");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent?.root?.children?.find(node => node.type === "Button")?.props.offsetX === 1, "Undo shortcut did not run while a Layers row button had focus.");
    await buttonLayer.click();
    await pageView.keyboard.press("Delete");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(!savedContent?.root?.children?.some(node => node.type === "Button"), "Delete shortcut did not run while a Layers row button had focus.");
    await pageView.keyboard.press("Control+z");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent?.root?.children?.some(node => node.type === "Button"), "Undo did not restore the Component deleted from Layers.");
    assert(await buttonLayer.getAttribute("aria-pressed") === "true", "Undo must restore the pre-delete Component selection.");
    await pageView.keyboard.press("Control+y");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(!savedContent?.root?.children?.some(node => node.type === "Button"), "Ctrl/Cmd+Y must redo the deletion.");
    await pageView.keyboard.press("Control+z");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(await buttonLayer.getAttribute("aria-pressed") === "true", "Undo must restore the deleted Component and its selection.");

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
    await pageView.locator(`[data-building-layer-node-id="${offlineButtonId}"]`).click();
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
    const reopenedLayers = await pageView.locator(".building-layer-tree").first().innerText();
    assert(reopenedLayers.includes("Text") && reopenedLayers.includes("Button") && reopenedLayers.includes("Link"), "Saved Draft Components must be restored from the server after reload and reopening.");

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
    await pageView.locator(`[data-building-layer-node-id="${reopenedButton.id}"]`).click();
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
    assert(await pageView.locator(".edit-mode-menu").count() === 0, "Ordinary USER accounts must not see the global Edit Mode menu.");
    console.log("✓ Global Hidden UI defaults OFF, persists across application navigation, hides entry points when OFF, and is absent for USER accounts.");

    console.log("✓ Chromium Building Mode: Phase 4 required Icon.name validation, Page Link/A001 target validation, offline→online recovery, Layers drag/drop persistence, full Draft-tree reload equality and Live/Full Preview isolation; Phase 3 responsive viewports, Undo/Redo, concurrent-save safety, failed-save recovery and revision conflicts; Phase 1/2 editor acceptance.");
  } finally {
    await browser.close();
  }
}
try { await main(); } catch (error) { console.error(error); console.error(log); process.exitCode = 1; } finally { preview.kill("SIGTERM"); await delay(300); }
