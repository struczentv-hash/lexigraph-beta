const required = [
  "DATABASE_URL",
  "DATABASE_URL_UNPOOLED",
  "JWT_ACCESS_SECRET",
  "CORS_ALLOWED_ORIGINS",
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET_NAME",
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
if (!/^[a-f0-9]{32}$/i.test(process.env.R2_ACCOUNT_ID.trim())) {
  throw new Error("R2_ACCOUNT_ID must be a 32-character hexadecimal account ID.");
}

const bucket = process.env.R2_BUCKET_NAME.trim();
if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket)) {
  throw new Error("R2_BUCKET_NAME is not a valid R2 bucket name.");
}
if (/(?:^|-)(?:test|testing|sandbox|staging|nonprod|dev)(?:-|$)/i.test(bucket)) {
  throw new Error("Production R2 configuration must not point to a test/non-production bucket.");
}

const expiry = process.env.R2_PRESIGN_EXPIRES_SECONDS?.trim();
if (expiry && (!/^\d+$/.test(expiry) || Number(expiry) < 60 || Number(expiry) > 900)) {
  throw new Error("R2_PRESIGN_EXPIRES_SECONDS must be between 60 and 900.");
}

const origins = process.env.CORS_ALLOWED_ORIGINS.split(",").map((value) => value.trim()).filter(Boolean);
if (origins.includes("*") || !origins.includes("https://lexigraph-beta.struczentv.workers.dev")) {
  throw new Error("CORS_ALLOWED_ORIGINS must be an exact-origin allowlist including the production Cloudflare Worker; wildcards are forbidden.");
}
if (process.env.GEMINI_ENABLED.trim().toLowerCase() !== "false") {
  throw new Error("GEMINI_ENABLED must be explicitly set to false for this production rollout.");
}
if (process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_ACCOUNT_ID !== process.env.R2_ACCOUNT_ID) {
  throw new Error("CLOUDFLARE_ACCOUNT_ID must match R2_ACCOUNT_ID for the existing production account.");
}

console.log("Production environment preflight passed. Secret values were not printed.");
