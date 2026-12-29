import { describe, expect, it } from "vitest";
import { isValidPostgresConnectionString } from "./prisma.service.js";
describe("isValidPostgresConnectionString", () => {
  it("accepts PostgreSQL and Postgres URLs with a hostname", () => {
    expect(isValidPostgresConnectionString("postgresql://user:pass@db.example.com/app")).toBe(true);
    expect(isValidPostgresConnectionString("postgres://user:pass@db.example.com/app")).toBe(true);
  });
  it.each(["", "not-a-url", "https://db.example.com/app", "postgresql:///missing-host", "mysql://db.example.com/app"])("rejects invalid connection URL: %s", (value) => {
    expect(isValidPostgresConnectionString(value)).toBe(false);
  });
});
