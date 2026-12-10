import { afterEach, describe, expect, it } from "vitest";
import { AccessTokenService } from "./access-token.service.js";

describe("AccessTokenService", () => {
  const originalSecret = process.env.JWT_ACCESS_SECRET;

  afterEach(() => {
    if (originalSecret === undefined) delete process.env.JWT_ACCESS_SECRET;
    else process.env.JWT_ACCESS_SECRET = originalSecret;
  });

  it("fails during module initialization when the secret is missing or too short", () => {
    const service = new AccessTokenService();
    delete process.env.JWT_ACCESS_SECRET;
    expect(() => service.onModuleInit()).toThrow();
    process.env.JWT_ACCESS_SECRET = "short";
    expect(() => service.onModuleInit()).toThrow();
  });

  it("signs and verifies access tokens", () => {
    process.env.JWT_ACCESS_SECRET = "a-secure-test-secret-that-is-at-least-32-bytes";
    const service = new AccessTokenService();
    const signed = service.sign("user-id", "session-id");
    const claims = service.verify(signed.token);
    expect(claims.sub).toBe("user-id");
    expect(claims.sid).toBe("session-id");
    expect(signed.expiresIn).toBe(900);
  });
});
