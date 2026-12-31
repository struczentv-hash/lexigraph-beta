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
const targetSlug = "published-target";
const blank = { schemaVersion: 1, root: { id: "root", type: "Section", props: { background: "#FFFFFF", padding: "24px" }, children: [] } };
let draft = { revision: 1, content: blank };
let page = { id: pageId, title: "Browser Test Page", slug: "browser-test-page", exposure: "UNLISTED", activeVersionNumber: null, draft };
let savedContent = null;
const publishedTarget = { id: "00000000-0000-4000-8000-000000000112", title: "Published Target", slug: targetSlug, exposure: "PAGE_LINK", activeVersionNumber: 1, draft: null };
const pages = [publishedTarget, page];
const shared = { text: { type: "String", group: "Content" }, label: { type: "String", group: "Content" }, background: { type: "Color", group: "Appearance" }, color: { type: "Color", group: "Appearance" }, padding: { type: "String", group: "Layout" }, width: { type: "String", group: "Layout" }, height: { type: "String", group: "Layout" }, offsetX: { type: "Number", group: "Layout" }, offsetY: { type: "Number", group: "Layout" }, rotation: { type: "Number", group: "Layout" }, hidden: { type: "Boolean", group: "Advanced" } };
const types = ["Section","Container","Column","Row","Grid","Stack","Spacer","Text","Heading","Image","Icon","Divider","Badge","Link","Button","Input","Select","Empty State","Error State"];
const schemas = Object.fromEntries(types.map(type => [type, {
  ...shared,
  ...(type === "Spacer" ? { height: { type: "String", group: "Layout" } } : {}),
  ...(["Column","Row","Grid","Stack"].includes(type) ? { gap: { type: "String", group: "Layout" } } : {}),
  ...(type === "Row" ? { align: { type: "Enum", group: "Layout", values: ["start","center","end","stretch"] } } : {}),
  ...(type === "Grid" ? { columns: { type: "Number", group: "Layout", min: 1, max: 12, step: 1 } } : {}),
  ...(["Text","Heading"].includes(type) ? { fontSize: { type: "String", group: "Appearance", units: ["px","rem"] } } : {}),
  ...(type === "Heading" ? { level: { type: "Enum", group: "Content", values: ["h1","h2","h3","h4","h5","h6"] } } : {}),
  ...(type === "Image" ? { src: { type: "ImageReference", group: "Content" }, alt: { type: "String", group: "Content" }, fit: { type: "Enum", group: "Appearance", values: ["contain","cover","fill"] } } : {}),
  ...(type === "Icon" ? { name: { type: "String", group: "Content" } } : {}),
  ...(type === "Divider" ? { thickness: { type: "Number", group: "Appearance", min: 1, max: 12, step: 1 } } : {}),
  ...(["Badge","Button"].includes(type) ? { variant: { type: "Enum", group: "Appearance", values: type === "Badge" ? ["neutral","info","success","warning","danger"] : ["primary","secondary","tertiary"] } } : {}),
  ...(type === "Link" ? { targetSlug: { type: "String", group: "Behavior" }, openInNewTab: { type: "Boolean", group: "Behavior" } } : {}),
  ...(["Button","Input","Select"].includes(type) ? { disabled: { type: "Boolean", group: "Behavior" } } : {}),
  ...(type === "Input" || type === "Select" ? { placeholder: { type: "String", group: "Content" }, required: { type: "Boolean", group: "Behavior" } } : {}),
  ...(type === "Select" ? { options: { type: "Array", group: "Content" } } : {}),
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
      if (path === "/api/auth/me") return json(route, 200, { id: "00000000-0000-4000-8000-000000000010", username: "owner", role: "ADMIN", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" });
      if (path === "/api/users/me/appearance") return json(route, 200, { mode: "light", accentColor: "#4f46e5" });
      if (path === "/api/workspaces") return json(route, 200, []);
      if (path === "/api/media/me") return json(route, 200, { avatar: null, avatarInitial: "O", preferences: [] });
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
    await pageView.getByLabel("Hidden").check();
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const hiddenNode = savedContent.root.children.find(node => node.props.hidden === true);
    assert(hiddenNode && hiddenNode.id === hiddenNodeId, "Hidden must persist as a property while retaining the Component in the Draft.");
    await pageView.getByRole("button", { name: "Live Preview", exact: true }).click();
    assert(await pageView.locator(`[data-building-node-id="${hiddenNodeId}"]`).count() === 0, "Hidden Components must be omitted from Live Preview.");
    await pageView.getByRole("button", { name: "Edit", exact: true }).click();
    await pageView.getByRole("button", { name: "advanced", exact: true }).click();
    await pageView.getByLabel("Hidden").uncheck();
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
    assert(await publishedPageSelect.locator("option").count() === 2, "A001 must offer only the placeholder and already-published Pages.");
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
    await pageView.locator(".building-canvas-meta").click();
    await pageView.keyboard.press("ArrowRight");
    await pageView.keyboard.press("Shift+ArrowDown");
    await pageView.getByRole("button", { name: "Save now" }).click();
    await pageView.getByText(/^Saved/).first().waitFor();
    const nudgedButton = findNode(savedContent?.root, node => node.type === "Button");
    assert(nudgedButton?.props.offsetX === 1 && nudgedButton.props.offsetY === 10, "Keyboard nudge did not apply the 1px / 10px steps.");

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

    await pageView.getByRole("button", { name: "Version History" }).click();
    await pageView.getByRole("heading", { name: /Version History/ }).click();
    await pageView.keyboard.press("Delete");
    assert(savedContent?.root?.children?.some(node => node.type === "Button"), "Delete shortcut leaked through the Version History dialog.");
    await pageView.getByRole("button", { name: "Close" }).click();
    await pageView.getByRole("button", { name: "Exit", exact: true }).click();
    await pageView.waitForURL(/\/admin\/custom-configuration\/building-mode$/);
    assert(await pageView.locator(".sidebar").isVisible(), "Exit must restore the application Navigation Bar.");
    assert(await pageView.evaluate(() => !!document.elementFromPoint(10, 100)?.closest(".sidebar")), "The Navigation Bar must become hit-testable again after Exit.");
    await pageView.locator(".building-mode-subnav > button").nth(1).click();
    await pageView.getByRole("heading", { name: "Drafts & Pages" }).waitFor();
    await pageView.getByRole("button", { name: /Browser Test Page/ }).click();
    await pageView.locator(".building-editor-fullscreen").waitFor();
    assert((await pageView.locator(".building-editor-toolbar strong").textContent())?.includes("Browser Test Page"), "Reopening the Draft after Exit must restore the same Page.");
    const reopenedLayers = await pageView.locator(".building-layer-tree").first().innerText();
    assert(reopenedLayers.includes("Text") && reopenedLayers.includes("Button"), "Saved Draft Components must be restored from the server after Exit and reopening.");
    await pageView.getByRole("button", { name: "Exit", exact: true }).click();
    assert(await pageView.evaluate(() => !!document.elementFromPoint(10, 100)?.closest(".sidebar")), "Exit from the reopened Draft must restore the Navigation Bar.");
    // Building Mode is a child route outside the Admin navigation group. Re-expand Admin before selecting its Custom Configuration child.
    await pageView.getByRole("button", { name: "Admin", exact: true }).click();
    await pageView.getByRole("button", { name: "Custom Configuration", exact: true }).click();
    await pageView.getByRole("heading", { name: "Custom Configuration" }).waitFor();
    console.log("✓ Chromium Building Mode: HF#A landing Navigation Bar, conditional fullscreen Draft Editor, Exit/reopen persistence, background layers, taskbar routes/history, Canvas drag, batch properties, Undo/Redo, keyboard nudge and typed registries.");
  } finally {
    await browser.close();
  }
}
try { await main(); } catch (error) { console.error(error); console.error(log); process.exitCode = 1; } finally { preview.kill("SIGTERM"); await delay(300); }
