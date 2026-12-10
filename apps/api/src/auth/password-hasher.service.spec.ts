import { describe, expect, it } from "vitest";
import { PasswordHasher } from "./password-hasher.service.js";

describe("PasswordHasher", () => {
  const hasher = new PasswordHasher();

  it("stores a verifiable Argon2id hash rather than the password", async () => {
    const password = "correct horse battery staple";
    const hash = await hasher.hash(password);

    expect(hash).toMatch(/^\$argon2id\$/);
    expect(hash).not.toBe(password);
    await expect(hasher.verify(password, hash)).resolves.toBe(true);
  });

  it("rejects an incorrect password", async () => {
    const hash = await hasher.hash("correct password");
    await expect(hasher.verify("incorrect password", hash)).resolves.toBe(false);
  });

  it("fails closed for malformed stored hashes", async () => {
    await expect(hasher.verify("anything", "not-an-argon2-hash")).resolves.toBe(false);
  });
});
