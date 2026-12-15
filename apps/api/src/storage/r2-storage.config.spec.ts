import { describe, expect, it } from "vitest";
import {
  parseR2StorageConfig,
  R2_PRESIGN_EXPIRY_LIMITS,
} from "./r2-storage.config.js";

const completeEnvironment = {
  R2_ACCOUNT_ID: "0123456789abcdef0123456789abcdef",
  R2_ACCESS_KEY_ID: "test-access-key",
  R2_SECRET_ACCESS_KEY: "test-secret-key",
  R2_BUCKET_NAME: "lexigraph-media",
};

describe("parseR2StorageConfig", () => {
  it("keeps storage disabled when no R2 settings are present", () => {
    expect(parseR2StorageConfig({})).toBeNull();
  });

  it("builds the S3-compatible R2 endpoint from a complete configuration", () => {
    expect(parseR2StorageConfig(completeEnvironment)).toEqual({
      accountId: completeEnvironment.R2_ACCOUNT_ID,
      accessKeyId: completeEnvironment.R2_ACCESS_KEY_ID,
      secretAccessKey: completeEnvironment.R2_SECRET_ACCESS_KEY,
      bucketName: completeEnvironment.R2_BUCKET_NAME,
      presignExpiresSeconds: 300,
      endpoint: "https://0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com",
    });
  });

  it("rejects partial configuration instead of silently disabling storage", () => {
    expect(() =>
      parseR2StorageConfig({
        R2_ACCOUNT_ID: completeEnvironment.R2_ACCOUNT_ID,
      }),
    ).toThrow(/Incomplete R2 configuration/);
  });

  it("rejects malformed account IDs and bucket names", () => {
    expect(() =>
      parseR2StorageConfig({
        ...completeEnvironment,
        R2_ACCOUNT_ID: "not-an-account-id",
      }),
    ).toThrow(/R2_ACCOUNT_ID/);

    for (const bucketName of ["bad bucket", "Uppercase", "bad_name", "-bad", "ab"]) {
      expect(() =>
        parseR2StorageConfig({
          ...completeEnvironment,
          R2_BUCKET_NAME: bucketName,
        }),
      ).toThrow(/R2_BUCKET_NAME/);
    }
  });

  it("uses the documented bounded default expiry", () => {
    expect(R2_PRESIGN_EXPIRY_LIMITS).toEqual({
      default: 300,
      minimum: 60,
      maximum: 900,
    });
  });

  it("rejects an unsafe presigned URL expiry", () => {
    expect(() =>
      parseR2StorageConfig({
        ...completeEnvironment,
        R2_PRESIGN_EXPIRES_SECONDS: "3600",
      }),
    ).toThrow(/R2_PRESIGN_EXPIRES_SECONDS/);
  });
});
