import { ExecutionContext, ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { describe, expect, it, vi } from "vitest";
import { AuthenticatedUser } from "./auth.guard.js";
import { REQUIRED_ROLES_KEY } from "./roles.decorator.js";
import { RolesGuard } from "./roles.guard.js";

function contextFor(user?: AuthenticatedUser): ExecutionContext {
  return {
    getHandler: () => function handler() {},
    getClass: () => class Controller {},
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe("RolesGuard", () => {
  it("allows requests when no role metadata is declared", () => {
    const reflector = { getAllAndOverride: vi.fn().mockReturnValue(undefined) } as unknown as Reflector;
    expect(new RolesGuard(reflector).canActivate(contextFor())).toBe(true);
  });

  it("requires an authenticated user for protected role metadata", () => {
    const reflector = { getAllAndOverride: vi.fn().mockReturnValue(["ADMIN"]) } as unknown as Reflector;
    expect(() => new RolesGuard(reflector).canActivate(contextFor())).toThrow(UnauthorizedException);
  });

  it("allows ADMIN and denies USER on ADMIN-only routes", () => {
    const reflector = { getAllAndOverride: vi.fn().mockReturnValue(["ADMIN"]) } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    const admin: AuthenticatedUser = { id: "a", username: "Admin", role: "ADMIN", sessionId: "s1" };
    const user: AuthenticatedUser = { id: "u", username: "User", role: "USER", sessionId: "s2" };
    expect(guard.canActivate(contextFor(admin))).toBe(true);
    expect(() => guard.canActivate(contextFor(user))).toThrow(ForbiddenException);
    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(REQUIRED_ROLES_KEY, expect.any(Array));
  });
});
