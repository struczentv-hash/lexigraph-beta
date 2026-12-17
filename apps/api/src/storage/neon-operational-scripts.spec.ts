import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const scripts = [
  "apps/api/scripts/verify-neon-live.mjs",
  "apps/api/scripts/verify-production-neon.mjs",
  "apps/api/scripts/export-neon-migration-manifest.mjs",
  "apps/api/scripts/verify-neon-migration-dry-run.mjs",
  "apps/api/scripts/verify-production-env.mjs",
];

describe("Neon operational script syntax", () => {
  it.each(scripts)("parses %s without executing it", (script) => {
    expect(() => execFileSync(process.execPath, ["--check", script], {
      cwd: process.cwd(),
      stdio: "pipe",
    })).not.toThrow();
  });
});
