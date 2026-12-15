export interface R2StorageConfig {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  presignExpiresSeconds: number;
  endpoint: string;
}

type Environment = Readonly<Record<string, string | undefined>>;

const DEFAULT_PRESIGN_EXPIRY_SECONDS = 300;
const MIN_PRESIGN_EXPIRY_SECONDS = 60;
const MAX_PRESIGN_EXPIRY_SECONDS = 900;

const REQUIRED_KEYS = [
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET_NAME",
] as const;

/**
 * R2 is optional during development and remains disabled until every credential
 * is configured. Partial configuration is an error so a typo cannot silently
 * produce a half-configured storage integration.
 */
export function parseR2StorageConfig(
  env: Environment,
): R2StorageConfig | null {
  const values = REQUIRED_KEYS.map((key) => env[key]?.trim() ?? "");
  const configuredCount = values.filter(Boolean).length;

  if (configuredCount === 0) {
    return null;
  }

  if (configuredCount !== REQUIRED_KEYS.length) {
    const missing = REQUIRED_KEYS.filter((key) => !env[key]?.trim());
    throw new Error(
      `Incomplete R2 configuration. Missing: ${missing.join(", ")}.`,
    );
  }

  const [accountId, accessKeyId, secretAccessKey, bucketName] = values;

  if (!/^[a-f0-9]{32}$/i.test(accountId)) {
    throw new Error("R2_ACCOUNT_ID must be a 32-character hexadecimal Cloudflare account ID.");
  }

  if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucketName)) {
    throw new Error("R2_BUCKET_NAME must be 3–63 lowercase letters, numbers, or hyphens, with an alphanumeric first and last character.");
  }

  const rawExpiry = env.R2_PRESIGN_EXPIRES_SECONDS?.trim();
  const presignExpiresSeconds = rawExpiry
    ? Number(rawExpiry)
    : DEFAULT_PRESIGN_EXPIRY_SECONDS;

  if (
    !Number.isInteger(presignExpiresSeconds) ||
    presignExpiresSeconds < MIN_PRESIGN_EXPIRY_SECONDS ||
    presignExpiresSeconds > MAX_PRESIGN_EXPIRY_SECONDS
  ) {
    throw new Error(
      `R2_PRESIGN_EXPIRES_SECONDS must be an integer between ${MIN_PRESIGN_EXPIRY_SECONDS} and ${MAX_PRESIGN_EXPIRY_SECONDS}.`,
    );
  }

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    presignExpiresSeconds,
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  };
}

export const R2_PRESIGN_EXPIRY_LIMITS = {
  default: DEFAULT_PRESIGN_EXPIRY_SECONDS,
  minimum: MIN_PRESIGN_EXPIRY_SECONDS,
  maximum: MAX_PRESIGN_EXPIRY_SECONDS,
} as const;
