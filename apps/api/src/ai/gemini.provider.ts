import { Injectable, ServiceUnavailableException } from "@nestjs/common";

export type GeminiJsonSchema = Record<string, unknown>;

export class GeminiRetryableError extends Error {
  constructor(message: string, readonly retryAfterMs?: number) {
    super(message);
    this.name = "GeminiRetryableError";
  }
}

export class GeminiConfigurationError extends ServiceUnavailableException {
  constructor(message: string) {
    super(message);
  }
}

/**
 * Server-side Gemini REST adapter. It is deliberately disabled by default.
 * This adapter never selects another provider or changes the configured model.
 */
@Injectable()
export class GeminiProvider {
  isEnabled(): boolean {
    return process.env.GEMINI_ENABLED === "true";
  }

  async generateJson<T>(
    prompt: string,
    responseSchema: GeminiJsonSchema,
  ): Promise<T> {
    if (!this.isEnabled()) {
      throw new GeminiConfigurationError("Gemini processing is disabled.");
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      throw new GeminiConfigurationError("GEMINI_API_KEY is not configured.");
    }
    if (process.env.GEMINI_FREE_TIER_ONLY !== "true") {
      throw new GeminiConfigurationError(
        "Gemini is blocked until GEMINI_FREE_TIER_ONLY is explicitly confirmed.",
      );
    }
    if (!prompt.trim()) {
      throw new TypeError("Gemini prompt must not be empty.");
    }

    const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const endpoint =
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema,
          },
        }),
        signal: AbortSignal.timeout(30_000),
      });
    } catch {
      throw new GeminiRetryableError("Gemini network request failed.");
    }

    if (response.status === 429) {
      const retryAfter = Number(response.headers.get("retry-after"));
      throw new GeminiRetryableError(
        "Gemini quota or rate limit reached.",
        Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1_000 : undefined,
      );
    }
    if (response.status >= 500) {
      throw new GeminiRetryableError("Gemini service is temporarily unavailable.");
    }
    if (!response.ok) {
      // Do not include provider response bodies: they may contain sensitive diagnostics.
      throw new GeminiConfigurationError(
        `Gemini rejected the request (HTTP ${response.status}). Check the server-side configuration.`,
      );
    }

    let envelope: unknown;
    try {
      envelope = await response.json();
    } catch {
      throw new GeminiRetryableError("Gemini returned an unreadable response.");
    }

    const text = this.extractCandidateText(envelope);
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new GeminiRetryableError("Gemini returned invalid JSON.");
    }
  }

  private extractCandidateText(envelope: unknown): string {
    if (typeof envelope !== "object" || envelope === null || !("candidates" in envelope)) {
      throw new GeminiRetryableError("Gemini response did not contain candidates.");
    }
    const candidates = (envelope as { candidates?: unknown }).candidates;
    if (!Array.isArray(candidates) || candidates.length === 0) {
      throw new GeminiRetryableError("Gemini returned no candidate.");
    }
    const first = candidates[0];
    if (typeof first !== "object" || first === null || !("content" in first)) {
      throw new GeminiRetryableError("Gemini candidate had no content.");
    }
    const content = (first as { content?: unknown }).content;
    if (typeof content !== "object" || content === null || !("parts" in content)) {
      throw new GeminiRetryableError("Gemini candidate had no text parts.");
    }
    const parts = (content as { parts?: unknown }).parts;
    if (!Array.isArray(parts)) {
      throw new GeminiRetryableError("Gemini candidate text parts were invalid.");
    }
    const value = parts
      .filter((part): part is { text: string } =>
        typeof part === "object" && part !== null && "text" in part && typeof part.text === "string",
      )
      .map((part) => part.text)
      .join("")
      .trim();
    if (!value) throw new GeminiRetryableError("Gemini returned empty content.");
    return value;
  }
}
