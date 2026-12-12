import { afterEach, describe, expect, it, vi } from "vitest";
import {
  GeminiConfigurationError,
  GeminiProvider,
  GeminiRetryableError,
} from "./gemini.provider.js";

const original = {
  enabled: process.env.GEMINI_ENABLED,
  key: process.env.GEMINI_API_KEY,
  freeTier: process.env.GEMINI_FREE_TIER_ONLY,
  model: process.env.GEMINI_MODEL,
};

function restoreEnvironment() {
  for (const [key, value] of Object.entries({
    GEMINI_ENABLED: original.enabled,
    GEMINI_API_KEY: original.key,
    GEMINI_FREE_TIER_ONLY: original.freeTier,
    GEMINI_MODEL: original.model,
  })) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

afterEach(() => {
  restoreEnvironment();
  vi.unstubAllGlobals();
});

describe("GeminiProvider", () => {
  it("is disabled unless explicitly enabled", async () => {
    delete process.env.GEMINI_ENABLED;
    const provider = new GeminiProvider();
    expect(provider.isEnabled()).toBe(false);
    await expect(provider.generateJson("prompt", {})).rejects.toBeInstanceOf(GeminiConfigurationError);
  });

  it("requires explicit free-tier-only acknowledgement and a server key", async () => {
    process.env.GEMINI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "server-secret";
    delete process.env.GEMINI_FREE_TIER_ONLY;
    const provider = new GeminiProvider();
    await expect(provider.generateJson("prompt", {})).rejects.toThrow("GEMINI_FREE_TIER_ONLY");
    process.env.GEMINI_FREE_TIER_ONLY = "true";
    delete process.env.GEMINI_API_KEY;
    await expect(provider.generateJson("prompt", {})).rejects.toThrow("GEMINI_API_KEY");
  });

  it("sends structured JSON requests without putting the key in the URL", async () => {
    process.env.GEMINI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "server-secret";
    process.env.GEMINI_FREE_TIER_ONLY = "true";
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }],
    }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    delete process.env.GEMINI_MODEL;
    const provider = new GeminiProvider();
    await expect(provider.generateJson<{ ok: boolean }>("analyze", {
      type: "OBJECT",
      properties: { ok: { type: "BOOLEAN" } },
    })).resolves.toEqual({ ok: true });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/models/gemini-3.5-flash-lite:generateContent");
    expect(url).not.toContain("server-secret");
    expect(new Headers(init.headers).get("x-goog-api-key")).toBe("server-secret");
    expect(JSON.parse(String(init.body)).generationConfig.responseMimeType).toBe("application/json");
  });

  it("classifies quota responses as retryable", async () => {
    process.env.GEMINI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "server-secret";
    process.env.GEMINI_FREE_TIER_ONLY = "true";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", {
      status: 429,
      headers: { "retry-after": "12" },
    })));

    await expect(new GeminiProvider().generateJson("prompt", {})).rejects.toMatchObject({
      constructor: GeminiRetryableError,
      retryAfterMs: 12_000,
    });
  });

  it("does not expose provider response bodies for non-retryable errors", async () => {
    process.env.GEMINI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "server-secret";
    process.env.GEMINI_FREE_TIER_ONLY = "true";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("sensitive provider detail", { status: 400 })));

    await expect(new GeminiProvider().generateJson("prompt", {})).rejects.toThrow("HTTP 400");
    await expect(new GeminiProvider().generateJson("prompt", {})).rejects.not.toThrow("sensitive provider detail");
  });

  it("rejects malformed model JSON", async () => {
    process.env.GEMINI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "server-secret";
    process.env.GEMINI_FREE_TIER_ONLY = "true";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: "not-json" }] } }],
    }), { status: 200 })));

    await expect(new GeminiProvider().generateJson("prompt", {})).rejects.toBeInstanceOf(GeminiRetryableError);
  });
});
