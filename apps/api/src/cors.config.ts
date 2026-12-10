const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

/**
 * Parse a comma-separated CORS allowlist into exact origins.
 * Reject paths, credentials, query strings, fragments, wildcards, and non-HTTP(S) URLs
 * so a deployment typo fails at startup instead of silently disabling browser access.
 */
export function parseCorsAllowedOrigins(value: string | undefined): string[] {
  if (!value?.trim()) return [];

  const entries = value.split(",").map((entry) => entry.trim()).filter(Boolean);
  const origins = new Set<string>();

  for (const entry of entries) {
    let parsed: URL;
    try {
      parsed = new URL(entry);
    } catch {
      throw new Error(`Invalid CORS_ALLOWED_ORIGINS entry "${entry}". Provide an exact HTTP(S) origin, e.g. https://example.netlify.app.`);
    }

    if (
      !ALLOWED_PROTOCOLS.has(parsed.protocol) ||
      parsed.origin === "null" ||
      parsed.username ||
      parsed.password ||
      parsed.pathname !== "/" ||
      parsed.search ||
      parsed.hash ||
      entry.includes("*")
    ) {
      throw new Error(`Invalid CORS_ALLOWED_ORIGINS entry "${entry}". Entries must be exact HTTP(S) origins without paths, credentials, wildcards, query strings, or fragments.`);
    }

    origins.add(parsed.origin);
  }

  return [...origins];
}
