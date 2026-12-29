import { ServiceUnavailableException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { HealthController } from "./health.controller.js";
import type { PrismaService, DatabaseReadinessState } from "../prisma/prisma.service.js";

function createController(
  state: DatabaseReadinessState,
  ready = false,
) {
  const prisma = {
    getReadinessState: vi.fn(() => state),
    checkDatabaseReadiness: vi.fn(async () => ready),
  } as unknown as PrismaService;
  return { controller: new HealthController(prisma), prisma };
}

describe("HealthController readiness contract", () => {
  it("keeps liveness independent from database readiness", () => {
    const { controller } = createController("TEMPORARILY_UNAVAILABLE");
    expect(controller.getHealth()).toEqual({
      status: "ok",
      service: "lexigraph-api",
    });
  });

  it("returns READY only after the database probe succeeds", async () => {
    const { controller } = createController("TEMPORARILY_UNAVAILABLE", true);
    await expect(controller.getReadiness()).resolves.toEqual({
      status: "READY",
      service: "lexigraph-api",
      dependencies: { database: "READY" },
    });
  });

  it("reports INITIALIZING while the initial connection probe is running", async () => {
    const { controller, prisma } = createController("INITIALIZING");
    try {
      await controller.getReadiness();
      throw new Error("Expected readiness to be unavailable.");
    } catch (error) {
      expect(error).toBeInstanceOf(ServiceUnavailableException);
      expect((error as ServiceUnavailableException).getResponse()).toMatchObject({
        status: "INITIALIZING",
        dependencies: { database: "INITIALIZING" },
      });
    }
    expect(prisma.checkDatabaseReadiness).not.toHaveBeenCalled();
  });

  it("classifies database outages as temporary, not fatal", async () => {
    const { controller } = createController("TEMPORARILY_UNAVAILABLE", false);
    await expect(controller.getReadiness()).rejects.toMatchObject({
      response: {
        status: "TEMPORARILY_UNAVAILABLE",
        dependencies: { database: "UNAVAILABLE" },
      },
    });
  });

  it("returns only a stable fatal code for explicit fatal initialization state", async () => {
    const { controller } = createController("FATAL_ERROR");
    await expect(controller.getReadiness()).rejects.toMatchObject({
      response: {
        status: "FATAL_ERROR",
        error: { code: "INITIALIZATION_FAILED" },
      },
    });
  });
});
