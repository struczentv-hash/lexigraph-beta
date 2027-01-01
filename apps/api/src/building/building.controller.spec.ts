import { ForbiddenException, UnauthorizedException, type ExecutionContext } from "@nestjs/common";
import { GUARDS_METADATA } from "@nestjs/common/constants";
import { Reflector } from "@nestjs/core";
import { describe, expect, it } from "vitest";
import { AuthGuard } from "../auth/auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { REQUIRED_ROLES_KEY } from "../auth/roles.decorator.js";
import { BuildingApplicationController, BuildingController } from "./building.controller.js";

function contextFor(user?: { id: string; username: string; role: "ADMIN" | "USER"; sessionId: string }): ExecutionContext {
  const handler = () => undefined;
  return {
    getHandler: () => handler,
    getClass: () => BuildingController,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe("Building Controller authorization contract", () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  it("applies authentication and role guards to the entire Building API", () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, BuildingController)).toEqual([AuthGuard, RolesGuard]);
  });

  it("requires ADMIN for every protected Building endpoint", () => {
    expect(reflector.getAllAndOverride(REQUIRED_ROLES_KEY, [BuildingController])).toEqual(["ADMIN"]);
  });

  it("allows an authenticated ADMIN through the Building role guard", () => {
    expect(guard.canActivate(contextFor({
      id: "admin-id",
      username: "admin",
      role: "ADMIN",
      sessionId: "admin-session",
    }))).toBe(true);
  });

  it("denies an authenticated USER before any Building controller handler runs", () => {
    expect(() => guard.canActivate(contextFor({
      id: "user-id",
      username: "member",
      role: "USER",
      sessionId: "user-session",
    }))).toThrow(ForbiddenException);
  });

  it("requires authentication but does not restrict bound application Page reads to ADMIN", () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, BuildingApplicationController)).toEqual([AuthGuard]);
    expect(reflector.getAllAndOverride(REQUIRED_ROLES_KEY, [BuildingApplicationController])).toBeUndefined();
  });
  it("rejects a request without an authenticated user", () => {
    expect(() => guard.canActivate(contextFor())).toThrow(UnauthorizedException);
  });
});
