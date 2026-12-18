export interface NeonStorageConfig {
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  presignExpiresSeconds: number;
}
type Environment = Readonly<Record<string, string | undefined>>;
const REQUIRED = ["NEON_STORAGE_ENDPOINT", "NEON_STORAGE_REGION", "NEON_STORAGE_ACCESS_KEY_ID", "NEON_STORAGE_SECRET_ACCESS_KEY", "NEON_STORAGE_BUCKET"] as const;
export function parseNeonStorageConfig(env: Environment): NeonStorageConfig | null {
  const values = REQUIRED.map((key) => env[key]?.trim() ?? "");
  const count = values.filter(Boolean).length;
  if (count === 0) return null;
  if (count !== REQUIRED.length) {
    const missing = REQUIRED.filter((key) => !env[key]?.trim());
    throw new Error(`Incomplete Neon Object Storage configuration. Missing: ${missing.join(", ")}.`);
  }
  const [rawEndpoint, region, accessKeyId, secretAccessKey, bucketName] = values;
  let endpoint: URL;
  try { endpoint = new URL(rawEndpoint); } catch { throw new Error("NEON_STORAGE_ENDPOINT must be a valid HTTPS URL."); }
  if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password || endpoint.search || endpoint.hash || endpoint.pathname !== "/") {
    throw new Error("NEON_STORAGE_ENDPOINT must be an origin-only HTTPS endpoint without credentials, path, query, or fragment.");
  }
  if (!/^[a-z0-9-]{3,63}$/.test(bucketName)) throw new Error("NEON_STORAGE_BUCKET must be a valid bucket name.");
  if (!/^[a-z0-9-]+$/.test(region)) throw new Error("NEON_STORAGE_REGION is invalid.");
  const expiry = Number(env.NEON_STORAGE_PRESIGN_EXPIRES_SECONDS?.trim() || "300");
  if (!Number.isInteger(expiry) || expiry < 60 || expiry > 900) throw new Error("NEON_STORAGE_PRESIGN_EXPIRES_SECONDS must be between 60 and 900.");
  return { endpoint: endpoint.origin, region, accessKeyId, secretAccessKey, bucketName, presignExpiresSeconds: expiry };
}
