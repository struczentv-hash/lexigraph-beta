import { afterEach, describe, expect, it, vi } from "vitest";
import {
  GeminiConfigurationError,
  GeminiAuthenticationError,
  GeminiInputTooLargeError,
  GeminiPermanentError,
  GeminiProvider,
  GeminiQuotaError,
  GeminiRetryableError,
} from "./gemini.provider.js";

const original = {
  enabled: process.env.GEMINI_ENABLED,
  key: process.env.GEMINI_API_KEY,
  freeTier: process.env.GEMINI_FREE_TIER_ONLY,
  model: process.env.GEMINI_MODEL,
  maxInputTokens: process.env.GEMINI_MAX_INPUT_TOKENS,
};

function restoreEnvironment() {
  for (const [key, value] of Object.entries({
    GEMINI_ENABLED: original.enabled,
    GEMINI_API_KEY: original.key,
    GEMINI_FREE_TIER_ONLY: original.freeTier,
    GEMINI_MODEL: original.model,
    GEMINI_MAX_INPUT_TOKENS: original.maxInputTokens,
  })) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

afterEach(() => {
  restoreEnvironment();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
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
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ totalTokens: 42 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }],
      }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    delete process.env.GEMINI_MODEL;
    const provider = new GeminiProvider();
    await expect(provider.generateJson<{ ok: boolean }>("analyze", {
      type: "OBJECT",
      properties: { ok: { type: "BOOLEAN" } },
    })).resolves.toEqual({ ok: true });

    const [countUrl, countInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    const [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(countUrl).toContain(":countTokens");
    expect(url).toContain("/models/gemini-3.5-flash-lite:generateContent");
    expect(url).not.toContain("server-secret");
    expect(new Headers(init.headers).get("x-goog-api-key")).toBe("server-secret");
    expect(JSON.parse(String(countInit.body)).contents).toBeDefined();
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
      constructor: GeminiQuotaError,
      retryAfterMs: 12_000,
    });
  });

  it("does not expose provider response bodies for non-retryable errors", async () => {
    process.env.GEMINI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "server-secret";
    process.env.GEMINI_FREE_TIER_ONLY = "true";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("sensitive provider detail", { status: 400 })));

    await expect(new GeminiProvider().generateJson("prompt", {})).rejects.toBeInstanceOf(GeminiPermanentError);
    await expect(new GeminiProvider().generateJson("prompt", {})).rejects.not.toThrow("sensitive provider detail");
  });



  it("classifies invalid credentials and permissions separately from per-job request errors", async () => {
    process.env.GEMINI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "server-secret";
    process.env.GEMINI_FREE_TIER_ONLY = "true";
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("private diagnostic", { status: 401 }))
      .mockResolvedValueOnce(new Response("private diagnostic", { status: 403 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(new GeminiProvider().generateJson("prompt", {})).rejects.toBeInstanceOf(GeminiAuthenticationError);
    await expect(new GeminiProvider().generateJson("prompt", {})).rejects.toBeInstanceOf(GeminiAuthenticationError);
  });


  it("treats a per-request token-limit 429 as a job failure, not a project quota pause", async () => {
    process.env.GEMINI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "server-secret";
    process.env.GEMINI_FREE_TIER_ONLY = "true";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      error: {
        code: 429,
        message: "The input token count exceeds the maximum number of tokens allowed.",
        status: "RESOURCE_EXHAUSTED",
        details: [{
          "@type": "type.googleapis.com/google.rpc.QuotaFailure",
          violations: [{ quotaId: "GenerateContentInputTokensPerRequest" }],
        }],
      },
    }), { status: 429 })));
    await expect(new GeminiProvider().generateJson("oversized prompt", {})).rejects.toMatchObject({
      name: "GeminiPermanentError",
      message: expect.stringContaining("This import exceeds Gemini's per-request input-token limit"),
    });
  });

  it("parses an HTTP-date Retry-After header", async () => {
    process.env.GEMINI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "server-secret";
    process.env.GEMINI_FREE_TIER_ONLY = "true";
    const retryAt = new Date(Date.now() + 15_000);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", {
      status: 429,
      headers: { "retry-after": retryAt.toUTCString() },
    })));
    await expect(new GeminiProvider().generateJson("prompt", {})).rejects.toMatchObject({
      constructor: GeminiQuotaError,
      retryAfterMs: expect.any(Number),
    });
  });

  it("reads Google's RetryInfo retryDelay from the 429 error envelope without exposing the body", async () => {
    process.env.GEMINI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "server-secret";
    process.env.GEMINI_FREE_TIER_ONLY = "true";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      error: {
        code: 429,
        status: "RESOURCE_EXHAUSTED",
        details: [{ "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: "53.5s" }],
      },
    }), { status: 429 })));
    await expect(new GeminiProvider().generateJson("prompt", {})).rejects.toMatchObject({
      constructor: GeminiQuotaError,
      retryAfterMs: 53_500,
    });
  });


  it.each([
    ["invalid API key encoded in HTTP 400 ErrorInfo", 400, {
      error: { code: 400, status: "INVALID_ARGUMENT", details: [{ "@type": "type.googleapis.com/google.rpc.ErrorInfo", reason: "API_KEY_INVALID" }] },
    }, 400],
    ["FAILED_PRECONDITION encoded in HTTP 400", 400, {
      error: { code: 400, status: "FAILED_PRECONDITION", message: "Project precondition failed." },
    }, 400],
    ["unavailable model encoded in HTTP 404", 404, {
      error: { code: 404, status: "NOT_FOUND", message: "Model was not found." },
    }, 404],
  ])("pauses the project queue for %s", async (_label, httpStatus, body, expectedStatus) => {
    process.env.GEMINI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "server-secret";
    process.env.GEMINI_FREE_TIER_ONLY = "true";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: httpStatus as number })));
    await expect(new GeminiProvider().generateJson("prompt", {})).rejects.toMatchObject({
      name: "GeminiAuthenticationError",
      status: expectedStatus,
    });
  });

  it("recognizes daily project quota and waits for the next Pacific midnight even when RetryInfo is short", async () => {
    process.env.GEMINI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "server-secret";
    process.env.GEMINI_FREE_TIER_ONLY = "true";
    vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-24T12:00:00.000Z"));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      error: {
        code: 429,
        status: "RESOURCE_EXHAUSTED",
        details: [
          { "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: "1s" },
          {
            "@type": "type.googleapis.com/google.rpc.QuotaFailure",
            violations: [{
              quotaId: "GenerateRequestsPerDayPerProjectPerModel-FreeTier",
              quotaMetric: "generativelanguage.googleapis.com/generate_content_free_tier_requests",
            }],
          },
        ],
      },
    }), { status: 429 })));
    await expect(new GeminiProvider().generateJson("prompt", {})).rejects.toMatchObject({
      name: "GeminiQuotaError",
      dailyQuota: true,
      retryAfterMs: expect.any(Number),
    });
    try {
      await new GeminiProvider().generateJson("prompt", {});
    } catch (error) {
      expect((error as { retryAfterMs: number }).retryAfterMs).toBeGreaterThan(19 * 60 * 60 * 1_000);
    }
  });

  it("fails an oversized import before calling generateContent", async () => {
    process.env.GEMINI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "server-secret";
    process.env.GEMINI_FREE_TIER_ONLY = "true";
    process.env.GEMINI_MAX_INPUT_TOKENS = "100";
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ totalTokens: 101 }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(new GeminiProvider().generateJson("large prompt", {})).rejects.toBeInstanceOf(GeminiInputTooLargeError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain(":countTokens");
  });

  it("rejects malformed model JSON", async () => {
    process.env.GEMINI_ENABLED = "true";
    process.env.GEMINI_API_KEY = "server-secret";
    process.env.GEMINI_FREE_TIER_ONLY = "true";
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ totalTokens: 10 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text: "not-json" }] } }],
      }), { status: 200 })));

    await expect(new GeminiProvider().generateJson("prompt", {})).rejects.toBeInstanceOf(GeminiRetryableError);
  });
});
