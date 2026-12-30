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
const headers = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS", "access-control-allow-headers": "Content-Type,Authorization", "cache-control": "no-store" };
const json = (route, status, value) => route.fulfill({ status, contentType: "application/json", headers, body: JSON.stringify(value) });
const pageId = "00000000-0000-4000-8000-000000000111";
const targetSlug = "published-target";
const blank = { schemaVersion: 1, root: { id: "root", type: "Section", props: { background: "#FFFFFF", padding: "24px" }, children: [] } };
let draft = { revision: 1, content: blank };
let page = { id: pageId, title: "Browser Test Page", slug: "browser-test-page", exposure: "UNLISTED", activeVersionNumber: null, draft };
let savedContent = null;
const publishedTarget = { id: "00000000-0000-4000-8000-000000000112", title: "Published Target", slug: targetSlug, exposure: "PAGE_LINK", activeVersionNumber: 1, draft: null };
const pages = [publishedTarget, page];
const shared = { text: { type: "String" }, label: { type: "String" }, background: { type: "Color" }, color: { type: "Color" }, padding: { type: "String" }, width: { type: "String" }, height: { type: "String" }, offsetX: { type: "Number" }, offsetY: { type: "Number" }, rotation: { type: "Number" } };
const types = ["Section","Container","Column","Row","Grid","Stack","Spacer","Text","Heading","Image","Icon","Divider","Badge","Link","Button","Input","Select","Empty State","Error State"];
const schemas = Object.fromEntries(types.map(type => [type, { ...shared, ...(type === "Spacer" ? { height: { type: "String" } } : {}) }]));

async function main() {
  for (let i = 0; i < 60; i += 1) {
    try { if ((await fetch(base)).ok) break; } catch {}
    if (preview.exitCode !== null) throw new Error(log);
    await delay(500);
  }
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  try {
    const pageView = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await pageView.route("https://mock-media.test/**", route => route.fulfill({ status: 200, contentType: "image/png", headers: { "access-control-allow-origin": "*" }, body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/c9sAAAAASUVORK5CYII=", "base64") }));
    await pageView.route("https://lexigraph-beta.onrender.com/api/**", async route => {
      const request = route.request(), url = new URL(request.url()), path = url.pathname, method = request.method();
      if (method === "OPTIONS") return route.fulfill({ status: 204, headers, body: "" });
      if (path === "/api/health/ready") return json(route, 200, { status: "READY", service: "lexigraph-api", dependencies: { database: "READY" } });
      if (path === "/api/auth/setup-status") return json(route, 200, { adminExists: true });
      if (path === "/api/auth/login") return json(route, 200, { accessToken: "building-test-access", refreshToken: "building-test-refresh", tokenType: "Bearer", expiresIn: 900 });
      if (path === "/api/auth/me") return json(route, 200, { id: "00000000-0000-4000-8000-000000000010", username: "owner", role: "ADMIN", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" });
      if (path === "/api/users/me/appearance") return json(route, 200, { mode: "light", accentColor: "#4f46e5" });
      if (path === "/api/workspaces") return json(route, 200, []);
      if (path === "/api/media/me") return json(route, 200, { avatar: null, avatarInitial: "O", preferences: [{ scope: "APPLICATION", scopeKey: "APPLICATION", mediaAsset: { id: "global-background", version: 1 }, settings: { fit: "cover", position: "center", opacity: 1, blur: 0 } }, { scope: "PANEL", scopeKey: "page-content", mediaAsset: { id: "page-background", version: 1 }, settings: { fit: "cover", position: "center", opacity: 1, blur: 0 } }] });
      if (path.startsWith("/api/media/assets/") && path.endsWith("/read-url")) return json(route, 200, { url: `https://mock-media.test/${path.split("/")[4]}` });
      if (path === "/api/admin-diagnostic/public-settings") return json(route, 200, { icon: null });
      if (path === "/api/building/public/navigation-triggers") return json(route, 200, []);
      if (path === "/api/building/pages" && method === "GET") return json(route, 200, pages.map(item => ({ ...item, draft: item.draft ? { revision: item.draft.revision, updatedAt: new Date().toISOString() } : null })));
      if (path === "/api/building/pages" && method === "POST") return json(route, 201, page);
      if (path === `/api/building/pages/${pageId}` && method === "GET") return json(route, 200, page);
      if (path === `/api/building/pages/${pageId}/versions` && method === "GET") return json(route, 200, { versions: [], events: [] });
      if (path === `/api/building/pages/${pageId}/draft` && method === "PUT") {
        const body = request.postDataJSON();
        const action = body?.content?.root?.children?.find(node => node.type === "Button")?.action;
        if (action?.id === "A001" && action.input?.slug !== targetSlug) return json(route, 400, { message: "Action A001 target does not resolve to a published Page." });
        savedContent = body.content;
        draft = { revision: draft.revision + 1, content: body.content };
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
    await pageView.getByRole("button", { name: "Admin" }).click();
    await pageView.getByRole("button", { name: "Custom Configuration" }).click();
    await pageView.waitForFunction(() => getComputedStyle(document.querySelector(".workspace-main"), "::before").backgroundImage.includes("blob:"));
    assert((await pageView.locator(".workspace-main").evaluate(element => getComputedStyle(element, "::before").backgroundImage)).includes("blob:"), "The Global APPLICATION background must cover Custom Configuration.");
    await pageView.getByRole("button", { name: /Building Mode/ }).click();
    await pageView.getByRole("heading", { name: "Building Mode" }).waitFor();
    const editorShell = pageView.locator(".building-mode-page");
    await pageView.waitForFunction(() => getComputedStyle(document.querySelector(".building-mode-page"), "::before").backgroundImage.includes("blob:"));
    assert((await pageView.locator(".building-mode-page").evaluate(element => getComputedStyle(element, "::before").backgroundImage)).includes("blob:"), "The Global APPLICATION background must cover Building Mode.");
    assert((await pageView.locator(".building-mode-page").evaluate(element => getComputedStyle(element, "::after").backgroundImage)).includes("blob:"), "The PANEL background must be available as a local override.");
    const shellBox = await editorShell.boundingBox();
    assert(shellBox && shellBox.x === 0 && shellBox.y === 0 && shellBox.width === 1440 && shellBox.height === 900, "Building editor must occupy the full viewport and cover the application Navigation Bar.");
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

    await layerButtons.nth(1).click();
    await layerButtons.nth(2).click({ modifiers: ["Control"] });
    await pageView.getByText("2 Components", { exact: true }).waitFor();
    const selectedCanvasNodes = await pageView.locator(".building-page-frame div").evaluateAll(elements => elements.filter(element => getComputedStyle(element).outlineWidth === "2px").length);
    assert(selectedCanvasNodes >= 2, "Canvas did not visually indicate every selected Component.");
    await pageView.getByRole("button", { name: "style", exact: true }).click();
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

    await pageView.getByRole("button", { name: "Components", exact: true }).click();
    await pageView.getByRole("button", { name: "Button", exact: true }).click();
    await pageView.getByRole("button", { name: "interactions", exact: true }).click();
    const actionSelect = pageView.getByLabel("Registered Action");
    assert(await actionSelect.locator('option[value="A001"]').count() === 1, "Action selector did not load A001 from the backend registry.");
    await actionSelect.selectOption("A001");
    const publishedPageSelect = pageView.getByLabel("Published Page");
    assert(await publishedPageSelect.locator("option").count() === 2, "A001 must offer only the placeholder and already-published Pages.");
    assert(await pageView.getByLabel("Published Page slug").count() === 0, "A001 must not expose a free-text slug input.");
    await publishedPageSelect.selectOption(targetSlug);
    const bindingSelect = pageView.getByLabel("Text Data Binding");
    assert(await bindingSelect.locator('option[value="D001"]').count() === 1, "Data Binding selector did not load D001 from the backend registry.");
    await bindingSelect.selectOption("D001");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const button = savedContent?.root?.children?.find(node => node.type === "Button");
    assert(button?.action?.id === "A001" && button.action.input.slug === targetSlug, "The validated Action reference was not saved.");
    assert(button?.bindings?.some(binding => binding.bindingId === "D001"), "The registered Data Binding was not saved.");
    await pageView.locator(".building-canvas-meta").click();
    await pageView.keyboard.press("ArrowRight");
    await pageView.keyboard.press("Shift+ArrowDown");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const nudgedButton = savedContent?.root?.children?.find(node => node.type === "Button");
    assert(nudgedButton?.props.offsetX === 1 && nudgedButton.props.offsetY === 10, "Keyboard nudge did not apply the 1px / 10px steps.");

    await pageView.getByRole("button", { name: "Layers", exact: true }).click();
    const layerRows = pageView.locator(".building-layer-tree > button");
    await layerRows.nth(3).click();
    await pageView.keyboard.press("ArrowRight");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const layerNudged = savedContent?.root?.children?.find(node => node.type === "Button");
    assert(layerNudged?.props.offsetX === 2, "Arrow shortcut did not run while a Layers row button had focus.");
    await layerRows.nth(3).click();
    await pageView.keyboard.press("Control+z");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent?.root?.children?.find(node => node.type === "Button")?.props.offsetX === 1, "Undo shortcut did not run while a Layers row button had focus.");
    await layerRows.nth(3).click();
    await pageView.keyboard.press("Delete");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(!savedContent?.root?.children?.some(node => node.type === "Button"), "Delete shortcut did not run while a Layers row button had focus.");
    await pageView.keyboard.press("Control+z");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    assert(savedContent?.root?.children?.some(node => node.type === "Button"), "Undo did not restore the Component deleted from Layers.");

    await pageView.getByRole("button", { name: "Version History" }).click();
    await pageView.getByRole("heading", { name: /Version History/ }).click();
    await pageView.keyboard.press("Delete");
    assert(savedContent?.root?.children?.some(node => node.type === "Button"), "Delete shortcut leaked through the Version History dialog.");
    await pageView.getByRole("button", { name: "Close" }).click();
    await pageView.goBack();
    await pageView.getByRole("heading", { name: "Custom Configuration" }).waitFor();
    console.log("✓ Chromium Building Mode: background layers, full-viewport route navigation/history, direct Canvas drag, batch properties, atomic Undo/Redo, keyboard nudge and typed registries.");
  } finally {
    await browser.close();
  }
}
try { await main(); } catch (error) { console.error(error); console.error(log); process.exitCode = 1; } finally { preview.kill("SIGTERM"); await delay(300); }
