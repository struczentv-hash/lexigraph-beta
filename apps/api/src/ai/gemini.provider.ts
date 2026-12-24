import { Injectable, ServiceUnavailableException } from "@nestjs/common";

export type GeminiJsonSchema = Record<string, unknown>;

export class GeminiRetryableError extends Error {
  constructor(message: string, readonly retryAfterMs?: number) {
    super(message);
    this.name = "GeminiRetryableError";
  }
}
export class GeminiQuotaError extends GeminiRetryableError {
  constructor(retryAfterMs?: number, readonly dailyQuota = false) {
    super("Gemini quota or rate limit reached.", retryAfterMs);
    this.name = "GeminiQuotaError";
  }
}
export class GeminiAuthenticationError extends Error {
  constructor(readonly status: 400 | 401 | 403 | 404, reason: "invalid-key" | "precondition" | "permission" | "model-not-found" | "authentication") {
    const detail = reason === "invalid-key" ? "The Gemini API key is invalid."
      : reason === "precondition" ? "The Gemini project or API precondition is not satisfied."
      : reason === "model-not-found" ? "The configured Gemini model was not found or is no longer available."
      : "Gemini authentication or permission check failed.";
    super(`${detail} (HTTP ${status}). The AI queue is paused until an ADMIN corrects the configuration and resumes it.`);
    this.name = "GeminiAuthenticationError";
  }
}
export class GeminiPermanentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiPermanentError";
  }
}
export class GeminiInputTooLargeError extends GeminiPermanentError {
  constructor(readonly tokenCount: number, readonly maxTokens: number) {
    super(`Import request is too large: estimated request size is ${tokenCount.toLocaleString("en-US")} tokens (including schema and safety margin), above the configured ceiling of ${maxTokens.toLocaleString("en-US")} tokens. Reduce the incoming batch size.`);
    this.name = "GeminiInputTooLargeError";
  }
}
export class GeminiConfigurationError extends ServiceUnavailableException {
  constructor(message: string) {
    super(message);
  }
}

type ErrorEnvelope = {
  error?: {
    message?: string;
    status?: string;
    details?: Array<{
      "@type"?: string;
      retryDelay?: string;
      reason?: string;
      metadata?: Record<string, string>;
      violations?: Array<{ quotaId?: string; quotaMetric?: string; description?: string }>;
    }>;
  };
};

function isPerRequestTokenLimit(payload: unknown): boolean {
  if (typeof payload !== "object" || payload === null || !("error" in payload)) return false;
  const error = (payload as ErrorEnvelope).error;
  const message = typeof error?.message === "string" ? error.message : "";
  if (/input token count exceeds the maximum number of tokens allowed|per-request input token limit/i.test(message)) {
    return true;
  }
  const quotaFailure = error?.details?.find((detail) =>
    typeof detail["@type"] === "string" && detail["@type"].endsWith("google.rpc.QuotaFailure"),
  );
  return (quotaFailure?.violations ?? []).some((violation) => {
    const identity = `${violation.quotaId ?? ""} ${violation.quotaMetric ?? ""} ${violation.description ?? ""}`;
    return /input[_ -]?tokens?[_ -]?per[_ -]?request|tokens?[_ -]?per[_ -]?request|per[_ -]?request.*tokens?/i.test(identity);
  });
}

function errorEnvelope(payload: unknown): ErrorEnvelope["error"] | undefined {
  if (typeof payload !== "object" || payload === null || !("error" in payload)) return undefined;
  const error = (payload as ErrorEnvelope).error;
  return typeof error === "object" && error !== null ? error : undefined;
}

function configurationFailure(
  status: number,
  payload: unknown,
): GeminiAuthenticationError | undefined {
  const error = errorEnvelope(payload);
  const reasons = (error?.details ?? [])
    .map((detail) => [detail.reason, ...Object.values(detail.metadata ?? {})].filter(Boolean).join(" "))
    .join(" ");
  const identity = `${error?.status ?? ""} ${reasons} ${error?.message ?? ""}`.toUpperCase();
  if (status === 404) return new GeminiAuthenticationError(404, "model-not-found");
  if (status === 401) return new GeminiAuthenticationError(401, "authentication");
  if (status === 403) return new GeminiAuthenticationError(403, "permission");
  if (status === 400 && /API_KEY_INVALID|API KEY NOT VALID|INVALID API KEY/.test(identity)) {
    return new GeminiAuthenticationError(400, "invalid-key");
  }
  if (status === 400 && /FAILED_PRECONDITION/.test(identity)) {
    return new GeminiAuthenticationError(400, "precondition");
  }
  return undefined;
}

function isDailyQuota(payload: unknown): boolean {
  const error = errorEnvelope(payload);
  const identity = (error?.details ?? []).flatMap((detail) =>
    (detail.violations ?? []).flatMap((violation) => [
      violation.quotaId ?? "", violation.quotaMetric ?? "", violation.description ?? "",
    ]),
  ).join(" ").toLowerCase();
  return /per[_ -]?day|requests?[_ -]?per[_ -]?day|daily/.test(identity);
}

function millisecondsUntilNextPacificMidnight(now = Date.now()): number {
  const timeZone = "America/Los_Angeles";
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  });
  const parts = Object.fromEntries(formatter.formatToParts(new Date(now)).map((part) => [part.type, part.value]));
  const year = Number(parts.year), month = Number(parts.month), day = Number(parts.day);
  const nextLocalDate = new Date(Date.UTC(year, month - 1, day + 1));
  const target = { year: nextLocalDate.getUTCFullYear(), month: nextLocalDate.getUTCMonth() + 1, day: nextLocalDate.getUTCDate() };
  let candidate = Date.UTC(target.year, target.month - 1, target.day);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const atCandidate = Object.fromEntries(formatter.formatToParts(new Date(candidate)).map((part) => [part.type, part.value]));
    const representedUtc = Date.UTC(
      Number(atCandidate.year), Number(atCandidate.month) - 1, Number(atCandidate.day),
      Number(atCandidate.hour), Number(atCandidate.minute), Number(atCandidate.second),
    );
    candidate += Date.UTC(target.year, target.month - 1, target.day) - representedUtc;
  }
  return Math.max(1_000, candidate - now);
}

function parseRetryAfter(value: string | null, now = Date.now()): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value.trim());
  if (Number.isFinite(seconds) && seconds > 0) return Math.ceil(seconds * 1_000);
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) && timestamp > now ? timestamp - now : undefined;
}

function parseRetryDelay(payload: unknown): number | undefined {
  if (typeof payload !== "object" || payload === null || !("error" in payload)) return undefined;
  const details = (payload as ErrorEnvelope).error?.details;
  if (!Array.isArray(details)) return undefined;
  const retryInfo = details.find((detail) =>
    typeof detail === "object" && detail !== null &&
    typeof detail["@type"] === "string" &&
    detail["@type"].endsWith("google.rpc.RetryInfo"),
  );
  const match = typeof retryInfo?.retryDelay === "string"
    ? /^(\d+(?:\.\d+)?)s$/.exec(retryInfo.retryDelay.trim())
    : null;
  if (!match) return undefined;
  const milliseconds = Math.ceil(Number(match[1]) * 1_000);
  return Number.isFinite(milliseconds) && milliseconds > 0 ? milliseconds : undefined;
}

@Injectable()
export class GeminiProvider {
  isEnabled(): boolean {
    return process.env.GEMINI_ENABLED === "true";
  }

  async generateJson<T>(prompt: string, responseSchema: GeminiJsonSchema): Promise<T> {
    if (!this.isEnabled()) throw new GeminiConfigurationError("Gemini processing is disabled.");
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) throw new GeminiConfigurationError("GEMINI_API_KEY is not configured.");
    if (process.env.GEMINI_FREE_TIER_ONLY !== "true") {
      throw new GeminiConfigurationError("Gemini is blocked until GEMINI_FREE_TIER_ONLY is explicitly confirmed.");
    }
    if (!prompt.trim()) throw new TypeError("Gemini prompt must not be empty.");

    const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}`;
    const contents = [{ role: "user", parts: [{ text: prompt }] }];
    const maxTokensRaw = Number(process.env.GEMINI_MAX_INPUT_TOKENS);
    const maxTokens = Number.isSafeInteger(maxTokensRaw) && maxTokensRaw > 0 ? maxTokensRaw : 100_000;

    const countResponse = await this.request(`${endpoint}:countTokens`, apiKey, { contents });
    let countPayload: unknown;
    try { countPayload = await countResponse.json(); }
    catch { throw new GeminiRetryableError("Gemini token-count response was unreadable."); }
    const totalTokens = typeof countPayload === "object" && countPayload !== null && "totalTokens" in countPayload
      ? (countPayload as { totalTokens?: unknown }).totalTokens : undefined;
    if (typeof totalTokens !== "number" || !Number.isSafeInteger(totalTokens) || totalTokens < 0) {
      throw new GeminiRetryableError("Gemini token-count response did not contain a valid totalTokens value.");
    }
    // countTokens does not include responseSchema or all provider framing. Treat it as an estimate,
    // add a schema-size estimate and 20% headroom, then still classify any generation HTTP 400 per-job.
    const schemaEstimate = Math.ceil(new TextEncoder().encode(JSON.stringify(responseSchema)).length / 3);
    const safetyMargin = Math.ceil(maxTokens * 0.2);
    const estimatedTokens = totalTokens + schemaEstimate + safetyMargin;
    if (estimatedTokens > maxTokens) throw new GeminiInputTooLargeError(estimatedTokens, maxTokens);

    const response = await this.request(`${endpoint}:generateContent`, apiKey, {
      contents,
      generationConfig: { responseMimeType: "application/json", responseSchema },
    });
    let envelope: unknown;
    try { envelope = await response.json(); }
    catch { throw new GeminiRetryableError("Gemini returned an unreadable response."); }
    const text = this.extractCandidateText(envelope);
    try { return JSON.parse(text) as T; }
    catch { throw new GeminiRetryableError("Gemini returned invalid JSON."); }
  }

  private async request(endpoint: string, apiKey: string, body: unknown): Promise<Response> {
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30_000),
      });
    } catch {
      throw new GeminiRetryableError("Gemini network request failed.");
    }
    if (response.ok) return response;

    if (response.status === 429) {
      let payload: unknown;
      try { payload = await response.json(); } catch { payload = undefined; }
      if (isPerRequestTokenLimit(payload)) {
        throw new GeminiPermanentError("This import exceeds Gemini's per-request input-token limit. Reduce the batch size; the rest of the queue will continue.");
      }
      const retryAfterMs = parseRetryAfter(response.headers.get("retry-after")) ?? parseRetryDelay(payload);
      const dailyQuota = isDailyQuota(payload);
      const effectiveRetryAfterMs = dailyQuota
        ? Math.max(retryAfterMs ?? 0, millisecondsUntilNextPacificMidnight())
        : retryAfterMs;
      throw new GeminiQuotaError(effectiveRetryAfterMs, dailyQuota);
    }
    let errorPayload: unknown;
    if (response.status === 400 || response.status === 404 || response.status === 401 || response.status === 403) {
      try { errorPayload = await response.json(); } catch { errorPayload = undefined; }
      const configurationError = configurationFailure(response.status, errorPayload);
      if (configurationError) throw configurationError;
    }
    if (response.status >= 500 || response.status === 408) {
      throw new GeminiRetryableError(`Gemini service is temporarily unavailable (HTTP ${response.status}).`);
    }
    if (response.status === 400) {
      throw new GeminiPermanentError("Gemini rejected this import request (HTTP 400). Check the import batch content and request format.");
    }
    if (response.status === 404) {
      throw new GeminiPermanentError("Gemini returned HTTP 404 for a resource used by this request.");
    }
    throw new GeminiPermanentError(`Gemini rejected the request (HTTP ${response.status}).`);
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
    if (!Array.isArray(parts)) throw new GeminiRetryableError("Gemini candidate text parts were invalid.");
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
