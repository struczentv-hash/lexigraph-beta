import { ForbiddenException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { AuthorizationService } from "./authorization.service.js";
import { AuthenticatedUser } from "./auth.guard.js";

const admin: AuthenticatedUser = {
  id: "admin-id", username: "Admin", role: "ADMIN", sessionId: "admin-session",
};
const userA: AuthenticatedUser = {
  id: "user-a", username: "UserA", role: "USER", sessionId: "session-a",
};

describe("AuthorizationService", () => {
  const service = new AuthorizationService();

  it("allows ADMIN to query all owner-scoped records or filter a specific owner", () => {
    expect(service.getOwnerScope(admin)).toEqual({});
    expect(service.getOwnerScope(admin, "user-b")).toEqual({ userId: "user-b" });
    expect(() => service.assertCanAccessOwner(admin, "user-b")).not.toThrow();
  });

  it("restricts USER queries to their own userId", () => {
    expect(service.getOwnerScope(userA)).toEqual({ userId: "user-a" });
    expect(service.getOwnerScope(userA, "user-a")).toEqual({ userId: "user-a" });
    expect(() => service.assertCanAccessOwner(userA, "user-a")).not.toThrow();
  });

  it("rejects attempts by USER to request or access another owner", () => {
    expect(() => service.getOwnerScope(userA, "user-b")).toThrow(ForbiddenException);
    expect(() => service.assertCanAccessOwner(userA, "user-b")).toThrow(ForbiddenException);
  });
});
