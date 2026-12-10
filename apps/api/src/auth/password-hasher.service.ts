import { randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { argon2id, argon2Verify } from "hash-wasm";

const ARGON2_PARAMETERS = {
  parallelism: 1,
  iterations: 2,
  memorySize: 19 * 1024,
  hashLength: 32,
} as const;

@Injectable()
export class PasswordHasher {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(16);
    return argon2id({
      password,
      salt,
      ...ARGON2_PARAMETERS,
      outputType: "encoded",
    }) as Promise<string>;
  }

  async verify(password: string, encodedHash: string): Promise<boolean> {
    try {
      return await argon2Verify({ password, hash: encodedHash });
    } catch {
      return false;
    }
  }
}
