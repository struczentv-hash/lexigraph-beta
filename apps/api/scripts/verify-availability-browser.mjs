import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

const port = 4174;
const previewUrl = `http://127.0.0.1:${port}`;
const preview = spawn(process.execPath, [
  "node_modules/vite/bin/vite.js", "preview",
  "--host", "127.0.0.1", "--port", String(port), "--strictPort",
], { cwd: process.cwd(), env: process.env, stdio: ["ignore", "pipe", "pipe"] });
let previewLog = "";
preview.stdout.on("data", chunk => { previewLog += chunk.toString(); });
preview.stderr.on("data", chunk => { previewLog += chunk.toString(); });

let readinessMode = "WAITING";
let adminExists = false;
let publicSettingsCalls = 0;
let verifyPinCalls = 0;
let failSetupStatusOnce = false;
const readinessRequests = [];
const unexpectedWrites = [];
const customPinWrites = [];
const mediaUploadCalls = [];
const icon = { id: "00000000-0000-4000-8000-000000000001", version: 1 };
const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  "access-control-allow-headers": "Content-Type,Authorization",
  "cache-control": "no-store",
};

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};
const json = (route, status, body) => route.fulfill({
  status, contentType: "application/json", headers: corsHeaders, body: JSON.stringify(body),
});

async function waitForPreview() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (preview.exitCode !== null) throw new Error(`Vite preview exited early.\n${previewLog}`);
    try {
      const response = await fetch(previewUrl);
      if (response.ok) return;
    } catch { /* Preview is still starting. */ }
    await delay(500);
  }
  throw new Error(`Vite preview did not start.\n${previewLog}`);
}

async function attachApiMock(page) {
  await page.route("https://lexigraph-beta.onrender.com/api/**", async route => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders, body: "" });
      return;
    }
    if (request.method() !== "GET" && path !== "/api/admin-diagnostic/verify-pin") {
      unexpectedWrites.push({ method: request.method(), path });
    }

    if (path === "/api/health/ready" && request.method() === "GET") {
      readinessRequests.push({ at: Date.now(), mode: readinessMode });
      if (readinessMode === "READY") {
        await json(route, 200, {
          status: "READY", service: "lexigraph-api", dependencies: { database: "READY" },
        });
      } else if (readinessMode === "FATAL") {
        await json(route, 503, {
          status: "FATAL_ERROR", service: "lexigraph-api",
          dependencies: { database: "ERROR" }, error: { code: "INITIALIZATION_FAILED" },
        });
      } else if (readinessMode === "HTTP_500") {
        await json(route, 500, { message: "temporary server error" });
      } else {
        await json(route, 503, {
          status: "INITIALIZING", service: "lexigraph-api",
          dependencies: { database: "INITIALIZING" },
        });
      }
      return;
    }

    if (path === "/api/admin-diagnostic/public-settings" && request.method() === "GET") {
      publicSettingsCalls += 1;
      if (publicSettingsCalls === 1) {
        await json(route, 503, { message: "API is waking up" });
      } else {
        await json(route, 200, { icon });
      }
      return;
    }

    if (path === "/api/admin-diagnostic/verify-pin" && request.method() === "POST") {
      verifyPinCalls += 1;
      const body = request.postDataJSON();
      await json(route, 201, { success: body?.pin === "0420" });
      return;
    }

    if (path === "/api/auth/login" && request.method() === "POST") {
      await json(route, 200, { accessToken: "browser-test-access", refreshToken: "browser-test-refresh", tokenType: "Bearer", expiresIn: 900 });
      return;
    }

    if (path === "/api/auth/me" && request.method() === "GET") {
      await json(route, 200, { id: "00000000-0000-4000-8000-000000000010", username: "owner", role: "ADMIN", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" });
      return;
    }

    if (path === "/api/users/me/appearance" && request.method() === "GET") {
      await json(route, 200, { mode: "light", accentColor: "#4f46e5" });
      return;
    }

    if (path === "/api/workspaces" && request.method() === "GET") {
      await json(route, 200, []);
      return;
    }

    if (path === "/api/media/me" && request.method() === "GET") {
      await json(route, 200, { avatar: null, avatarInitial: "O", preferences: [] });
      return;
    }

    if (path === "/api/admin-diagnostic/admin/settings" && request.method() === "GET") {
      await json(route, 200, { pinConfigured: customPinWrites.length > 0, pinAvailable: true, icon });
      return;
    }

    if (path === "/api/admin-diagnostic/admin/pin" && request.method() === "PUT") {
      customPinWrites.push(request.postDataJSON()?.pin);
      await json(route, 200, { success: true });
      return;
    }

    if (path === "/api/media/uploads" && request.method() === "POST") {
      mediaUploadCalls.push("intent");
      await json(route, 201, {
        assetId: "00000000-0000-4000-8000-000000000020",
        url: "https://storage.test/presigned-upload",
        method: "PUT",
        headers: {},
      });
      return;
    }

    if (path === "/api/media/uploads/00000000-0000-4000-8000-000000000020/complete" && request.method() === "POST") {
      mediaUploadCalls.push("complete");
      await json(route, 200, { id: "00000000-0000-4000-8000-000000000020" });
      return;
    }

    if (path === "/api/media/system/00000000-0000-4000-8000-000000000020/publish" && request.method() === "POST") {
      mediaUploadCalls.push("publish");
      await json(route, 200, { success: true });
      return;
    }

    if (path === "/api/admin-diagnostic/admin/icon" && request.method() === "PUT") {
      mediaUploadCalls.push("attach");
      await json(route, 200, { success: true });
      return;
    }

    if (path === "/api/auth/setup-status" && request.method() === "GET") {
      if (failSetupStatusOnce) {
        failSetupStatusOnce = false;
        readinessMode = "WAITING";
        await json(route, 503, { message: "temporary API outage" });
      } else {
        await json(route, 200, { adminExists });
      }
      return;
    }

    if (path.startsWith("/api/media/system/") && request.method() === "GET") {
      await route.fulfill({
        status: 200, contentType: "image/svg+xml", headers: corsHeaders,
        body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#6366f1"/></svg>',
      });
      return;
    }

    if (path === "/api/health" && request.method() === "GET") {
      await json(route, 200, { status: "ok", service: "lexigraph-api" });
      return;
    }

    await json(route, 404, { message: "Not found" });
  });

  await page.route("https://storage.test/**", async route => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({
        status: 204,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "PUT,OPTIONS",
          "access-control-allow-headers": "*",
        },
      });
      return;
    }
    if (route.request().method() === "PUT") {
      mediaUploadCalls.push("storage");
      await route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, body: "" });
      return;
    }
    await route.fulfill({ status: 405, body: "Method not allowed" });
  });
}

async function main() {
  await waitForPreview();
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  try {
    // Mobile cold-start, shared image retry, PIN entry and isolated Review Mode.
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mobile.emulateMedia({ reducedMotion: "reduce" });
    await attachApiMock(mobile);
    await mobile.goto(previewUrl, { waitUntil: "domcontentloaded" });
    await mobile.getByRole("heading", { name: "Đang thiết lập hệ thống..." }).waitFor();
    assert(readinessRequests.length >= 1, "Cold Start did not send its first readiness request immediately.");

    await mobile.getByRole("heading", { name: "Đang cấu hình lại hệ thống..." }).waitFor({ timeout: 15_000 });
    const waitingGear = mobile.locator(".availability-gear").first();
    assert((await waitingGear.evaluate(element => element.tagName.toLowerCase())) === "svg",
      "The availability indicator must be a dedicated SVG cog, not a Unicode glyph.");
    const waitingAnimation = await waitingGear.evaluate(element => getComputedStyle(element).animationName);
    assert(waitingAnimation !== "none", "The WAITING cog should continuously rotate.");
    const transformBefore = await waitingGear.evaluate(element => getComputedStyle(element).transform);
    await mobile.waitForTimeout(180);
    const transformAfter = await waitingGear.evaluate(element => getComputedStyle(element).transform);
    assert(transformBefore !== transformAfter, "The SVG cog transform did not advance while WAITING.");
    const progress = await mobile.locator(".availability-progress-label").textContent();
    assert(progress?.trim() === "99.9%", `WAITING progress should hold at 99.9%; got ${progress}.`);

    const hiddenImage = mobile.locator(".availability-hidden-entry img");
    await hiddenImage.waitFor({ state: "visible", timeout: 8_000 });
    assert(publicSettingsCalls >= 2, "Public settings were not retried after the first transient failure.");
    const hiddenImageSrc = await hiddenImage.getAttribute("src");
    await mobile.locator(".availability-hidden-entry").click();
    await mobile.getByRole("heading", { name: "Alyosha Exclusive!!!" }).waitFor();
    const hero = mobile.locator(".availability-pin-hero");
    await hero.waitFor({ state: "visible" });
    const heroSrc = await hero.getAttribute("src");
    assert(hiddenImageSrc && hiddenImageSrc === heroSrc,
      "The hidden entry and PIN-screen hero must use the exact same configured image URL.");

    await mobile.getByLabel("PIN").fill("0420");
    await mobile.getByRole("button", { name: /^Accept/ }).click();
    await mobile.getByText("SIMULATION ONLY · START").waitFor();
    assert(verifyPinCalls === 1, "Review Mode should verify the PIN exactly once.");
    assert(unexpectedWrites.length === 0, "Review Mode issued an unexpected application write.");
    const reviewGear = mobile.locator(".availability-gear").last();
    const startAnimation = await reviewGear.evaluate(element => getComputedStyle(element).animationName);
    assert(startAnimation !== "none", `Reduced-motion START gear should animate; got ${startAnimation}.`);

    for (const step of ["WAIT", "ERROR", "RECONNECT", "READY"]) {
      await mobile.getByRole("button", { name: /Next step/ }).click();
      await mobile.getByText(`SIMULATION ONLY · ${step}`).waitFor();
      const animationName = await reviewGear.evaluate(element => getComputedStyle(element).animationName);
      if (step === "READY") {
        assert(animationName === "none", `READY gear should remain stopped; got ${animationName}.`);
      } else {
        assert(animationName !== "none", `Reduced-motion ${step} gear should animate; got ${animationName}.`);
        const before = await reviewGear.evaluate(element => getComputedStyle(element).transform);
        await mobile.waitForTimeout(180);
        const after = await reviewGear.evaluate(element => getComputedStyle(element).transform);
        assert(before !== after, `Reduced-motion ${step} gear transform did not advance.`);
      }
    }
    await mobile.getByRole("button", { name: /Restart/ }).click();
    await mobile.getByText("SIMULATION ONLY · START").waitFor();
    await mobile.getByRole("button", { name: /Play/ }).click();
    await mobile.getByText("SIMULATION ONLY · WAIT").waitFor({ timeout: 4_000 });
    await mobile.getByRole("button", { name: /Pause/ }).click();
    await mobile.waitForTimeout(2_800);
    assert(await mobile.getByText("SIMULATION ONLY · WAIT").isVisible(),
      "Paused Review Mode playback advanced without user action.");
    assert(await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      "Review Mode overflows the mobile viewport horizontally.");
    await mobile.getByRole("button", { name: "Exit Review Mode" }).click();
    await mobile.getByRole("heading", { name: "Đang cấu hình lại hệ thống..." }).waitFor();
    console.log("✓ Chromium mobile: Cold Start, WAITING progress, shared icon, PIN, all five Review Mode states under reduced motion, playback controls and viewport fit.");
    // READY exposes the same preview entry on the normal Sign in screen.
    readinessMode = "READY";
    adminExists = true;
    await mobile.reload({ waitUntil: "domcontentloaded" });
    await mobile.getByRole("heading", { name: "Welcome back." }).waitFor({ timeout: 8_000 });
    const loginEntry = mobile.locator(".availability-hidden-entry");
    await loginEntry.waitFor({ state: "visible", timeout: 8_000 });
    const loginImage = loginEntry.locator("img");
    await loginImage.waitFor({ state: "visible" });
    const loginImageSrc = await loginImage.getAttribute("src");
    await loginEntry.click();
    await mobile.getByRole("heading", { name: "Alyosha Exclusive!!!" }).waitFor();
    const loginHeroSrc = await mobile.locator(".availability-pin-hero").getAttribute("src");
    assert(loginImageSrc && loginImageSrc === loginHeroSrc,
      "The Sign in entry and PIN-screen hero must use the same configured image.");
    await mobile.getByLabel("PIN").fill("0420");
    await mobile.getByRole("button", { name: /^Accept/ }).click();
    await mobile.getByText("SIMULATION ONLY · START").waitFor();
    await mobile.getByRole("button", { name: "Exit Review Mode" }).click();
    await mobile.getByRole("heading", { name: "Welcome back." }).waitFor();

    await mobile.getByLabel("Username").fill("owner");
    await mobile.getByLabel("Password").fill("test-password");
    await mobile.getByRole("button", { name: /Sign in/ }).click();
    await mobile.getByRole("button", { name: /Admin/ }).waitFor();
    await mobile.getByRole("button", { name: "Admin" }).click();
    await mobile.getByRole("button", { name: "Custom Configuration" }).click();
    await mobile.getByRole("heading", { name: "Custom Configuration" }).waitFor();
    const previewSection = mobile.getByRole("button", { name: /Preview Button and PIN/ });
    await previewSection.waitFor();
    assert(await mobile.locator('input[type="file"]').count() === 0,
      "The Custom Configuration landing page must show section bars, not inline settings.");
    await previewSection.click();
    await mobile.getByRole("heading", { name: "Preview Button and PIN" }).waitFor();
    await mobile.getByRole("button", { name: /Back to Custom Configuration/ }).click();
    await mobile.getByRole("heading", { name: "Custom Configuration" }).waitFor();
    await mobile.getByRole("button", { name: /Preview Button and PIN/ }).click();
    await mobile.getByRole("heading", { name: "Preview Button and PIN" }).waitFor();

    await mobile.locator('input[type="file"]').setInputFiles({
      name: "custom-preview.png", mimeType: "image/png", buffer: Buffer.from("browser-test-image"),
    });
    await mobile.getByRole("button", { name: "Upload and apply image" }).click();
    await mobile.getByText("The shared Preview Button and PIN image was updated.").waitFor();
    assert(mediaUploadCalls.join(",") === "intent,storage,complete,publish,attach",
      `Image upload stages ran in the wrong order: ${mediaUploadCalls.join(",")}.`);

    await mobile.getByLabel("Create Custom PIN").fill("0420");
    await mobile.getByRole("button", { name: "Save PIN" }).click();
    await mobile.getByText("Admin diagnostic PIN saved.").waitFor();
    assert(customPinWrites.length === 1 && customPinWrites[0] === "0420",
      "The Custom PIN form did not submit the entered four-digit PIN.");
    console.log("✓ Chromium mobile: separate Custom Configuration child page, back navigation, image upload pipeline and independent PIN setup.");
    unexpectedWrites.length = 0; // Isolate subsequent Runtime Recovery assertions from the intentional sign-in request.


    // Fatal classification, exact message/progress, reduced motion and Refresh Page.
    readinessMode = "FATAL";
    const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await attachApiMock(desktop);
    await desktop.emulateMedia({ reducedMotion: "reduce" });
    await desktop.goto(previewUrl, { waitUntil: "domcontentloaded" });
    await desktop.getByRole("heading", { name: "Hệ thống lỗi, vui lòng liên hệ admin." }).waitFor();
    assert((await desktop.locator(".availability-progress-label").textContent())?.trim() === "-3.67%",
      "Fatal ERROR did not show the special -3.67% progress state.");
    const animationName = await desktop.locator(".availability-gear").evaluate(element => getComputedStyle(element).animationName);
    assert(animationName !== "none", `Reduced-motion ERROR gear should keep rotating; got ${animationName}.`);
    const errorDuration = await desktop.locator(".availability-gear").evaluate(element => getComputedStyle(element).animationDuration);
    assert(errorDuration === "0.65s", `ERROR gear should use the faster rotation; got ${errorDuration}.`);
    assert(await desktop.getByRole("button", { name: "Refresh Page" }).isVisible(),
      "Fatal ERROR is missing the Refresh Page control.");
    readinessMode = "READY";
    await desktop.getByRole("button", { name: "Refresh Page" }).click();
    await desktop.locator(".availability-screen").waitFor({ state: "detached", timeout: 8_000 });
    console.log("✓ Chromium desktop: explicit fatal state, forced reduced-motion ERROR gear, special progress and functional refresh.");

    // Generic 500 is not a fatal classification.
    readinessMode = "HTTP_500";
    const transient = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await attachApiMock(transient);
    await transient.goto(previewUrl, { waitUntil: "domcontentloaded" });
    await transient.getByRole("heading", { name: "Đang thiết lập hệ thống..." }).waitFor();
    await transient.waitForTimeout(700);
    assert(!(await transient.getByRole("heading", { name: "Hệ thống lỗi, vui lòng liên hệ admin." }).count()),
      "Generic HTTP 500 was incorrectly classified as fatal ERROR.");
    await transient.close();
    console.log("✓ Chromium: generic HTTP 500 remains a transient initialization state.");

    // Runtime Recovery preserves the already-entered application and retries readiness.
    readinessMode = "READY";
    failSetupStatusOnce = true;
    const recovery = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await attachApiMock(recovery);
    await recovery.goto(previewUrl, { waitUntil: "domcontentloaded" });
    await recovery.locator(".availability-screen").waitFor({ state: "detached", timeout: 8_000 });
    await recovery.locator(".availability-recovery-banner").waitFor({ state: "visible", timeout: 5_000 });
    const beforeProbe = readinessRequests.length;
    await recovery.waitForTimeout(3_300);
    assert(readinessRequests.length > beforeProbe, "Runtime Recovery did not perform its first 3-second readiness retry.");
    assert(await recovery.locator(".availability-screen").count() === 0,
      "Runtime Recovery replaced the existing application with Cold Start UI.");
    readinessMode = "READY";
    await recovery.waitForTimeout(6_300);
    await recovery.locator(".availability-recovery-banner").waitFor({ state: "detached", timeout: 2_000 });
    assert(unexpectedWrites.length === 0, "Runtime Recovery replayed or issued an application write.");
    console.log("✓ Chromium: Runtime Recovery preserves the app, probes readiness and clears the banner after READY.");
  } finally {
    await browser.close();
  }
}

try {
  await main();
} catch (error) {
  console.error(error);
  console.error(previewLog);
  process.exitCode = 1;
} finally {
  preview.kill("SIGTERM");
  await delay(300);
}
