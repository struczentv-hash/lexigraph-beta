const required = [
  "DATABASE_URL",
  "DATABASE_URL_UNPOOLED",
  "JWT_ACCESS_SECRET",
  "ADMIN_DIAGNOSTIC_PIN_PEPPER",
  "CORS_ALLOWED_ORIGINS",
  "NEON_STORAGE_ENDPOINT",
  "NEON_STORAGE_REGION",
  "NEON_STORAGE_ACCESS_KEY_ID",
  "NEON_STORAGE_SECRET_ACCESS_KEY",
  "NEON_STORAGE_BUCKET",
  "NEON_STORAGE_CORS_ORIGIN",
  "API_PUBLIC_BASE_URL",
  "GEMINI_ENABLED",
];

const missing = required.filter((key) => !process.env[key]?.trim());
if (missing.length) {
  throw new Error(`Production preflight missing required environment variables: ${missing.join(", ")}`);
}

function assertPostgresUrl(key) {
  let parsed;
  try {
    parsed = new URL(process.env[key]);
  } catch {
    throw new Error(`${key} must be a valid PostgreSQL URL.`);
  }
  if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
    throw new Error(`${key} must use the PostgreSQL protocol.`);
  }
}

assertPostgresUrl("DATABASE_URL");
assertPostgresUrl("DATABASE_URL_UNPOOLED");

if (process.env.JWT_ACCESS_SECRET.trim().length < 32) {
  throw new Error("JWT_ACCESS_SECRET must contain at least 32 characters.");
}
if (process.env.ADMIN_DIAGNOSTIC_PIN_PEPPER.trim().length < 32) {
  throw new Error("ADMIN_DIAGNOSTIC_PIN_PEPPER must contain at least 32 characters.");
}
const endpoint = new URL(process.env.NEON_STORAGE_ENDPOINT);
if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password || endpoint.search || endpoint.hash || endpoint.pathname !== "/") {
  throw new Error("NEON_STORAGE_ENDPOINT must be an origin-only HTTPS endpoint.");
}
if (process.env.NEON_STORAGE_REGION.trim() !== "ap-southeast-1") {
  throw new Error("NEON_STORAGE_REGION must match the configured Neon project region ap-southeast-1.");
}
const bucket = process.env.NEON_STORAGE_BUCKET.trim();
if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket)) {
  throw new Error("NEON_STORAGE_BUCKET is not a valid bucket name.");
}
if (/(?:^|-)(?:test|testing|sandbox|staging|nonprod|dev)(?:-|$)/i.test(bucket)) {
  throw new Error("Production Neon configuration must not point to a test/non-production bucket.");
}
const apiBase = new URL(process.env.API_PUBLIC_BASE_URL);
if (apiBase.protocol !== "https:" || apiBase.username || apiBase.password || apiBase.search || apiBase.hash || !["", "/"].includes(apiBase.pathname)) {
  throw new Error("API_PUBLIC_BASE_URL must be an HTTPS origin.");
}
if (!/^https:\/\//.test(process.env.NEON_STORAGE_CORS_ORIGIN.trim())) {
  throw new Error("NEON_STORAGE_CORS_ORIGIN must be an HTTPS frontend origin.");
}

const origins = process.env.CORS_ALLOWED_ORIGINS.split(",").map((value) => value.trim()).filter(Boolean);
if (origins.includes("*") || !origins.includes("https://lexigraph-beta.struczentv.workers.dev") || !origins.includes(process.env.NEON_STORAGE_CORS_ORIGIN.trim())) {
  throw new Error("CORS_ALLOWED_ORIGINS must be an exact-origin allowlist including the production Cloudflare Worker; wildcards are forbidden.");
}
if (process.env.GEMINI_ENABLED.trim().toLowerCase() !== "false") {
  throw new Error("GEMINI_ENABLED must be explicitly set to false for this production rollout.");
}
console.log("Production environment preflight passed. Secret values were not printed.");
