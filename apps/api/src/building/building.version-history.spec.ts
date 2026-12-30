import { ConflictException, NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { BuildingService, collectBuildingPageLinkTargets } from "./building.service.js";
import { PrismaService } from "../prisma/prisma.service.js";

function setup() {
  const tx = {
    buildingPage: {
      findUnique: vi.fn(),
      update: vi.fn().mockResolvedValue({ id: "page-1", activeVersionNumber: 1 }),
    },
    buildingPublishedVersion: { findUnique: vi.fn() },
    buildingPublicationEvent: {
      create: vi.fn().mockResolvedValue({ id: "event-1", action: "ROLLED_BACK" }),
    },
  };
  const prisma = {
    $transaction: vi.fn(async (callback: (value: typeof tx) => Promise<unknown>) => callback(tx)),
  } as unknown as PrismaService;
  return { service: new BuildingService(prisma), tx };
}

describe("Building Published Version rollback", () => {
  it("activates an existing immutable version and records an audit event without touching the Draft", async () => {
    const { service, tx } = setup();
    tx.buildingPage.findUnique.mockResolvedValue({ id: "page-1", activeVersionNumber: 3 });
    tx.buildingPublishedVersion.findUnique.mockResolvedValue({
      id: "version-1", pageId: "page-1", versionNumber: 1, contentHash: "a".repeat(64),
    });

    const result = await service.rollback("admin-1", "page-1", 1, 3);

    expect(tx.buildingPage.update).toHaveBeenCalledWith({
      where: { id: "page-1" }, data: { activeVersionNumber: 1 },
    });
    expect(tx.buildingPublicationEvent.create).toHaveBeenCalledWith({
      data: {
        pageId: "page-1",
        action: "ROLLED_BACK",
        activatedVersionNumber: 1,
        previousVersionNumber: 3,
        actorAdminId: "admin-1",
      },
    });
    expect(result.activeVersionNumber).toBe(1);
  });

  it("rejects rollback when the active version changed since history was loaded", async () => {
    const { service, tx } = setup();
    tx.buildingPage.findUnique.mockResolvedValue({ id: "page-1", activeVersionNumber: 4 });

    await expect(service.rollback("admin-1", "page-1", 1, 3)).rejects.toBeInstanceOf(ConflictException);
    expect(tx.buildingPublishedVersion.findUnique).not.toHaveBeenCalled();
    expect(tx.buildingPage.update).not.toHaveBeenCalled();
  });

  it("rejects a version that does not belong to the selected Page", async () => {
    const { service, tx } = setup();
    tx.buildingPage.findUnique.mockResolvedValue({ id: "page-1", activeVersionNumber: 3 });
    tx.buildingPublishedVersion.findUnique.mockResolvedValue(null);

    await expect(service.rollback("admin-1", "page-1", 1, 3)).rejects.toBeInstanceOf(NotFoundException);
    expect(tx.buildingPage.update).not.toHaveBeenCalled();
    expect(tx.buildingPublicationEvent.create).not.toHaveBeenCalled();
  });

  it("rejects rolling back to the already active version", async () => {
    const { service, tx } = setup();
    tx.buildingPage.findUnique.mockResolvedValue({ id: "page-1", activeVersionNumber: 3 });
    tx.buildingPublishedVersion.findUnique.mockResolvedValue({ id: "version-3", versionNumber: 3 });

    await expect(service.rollback("admin-1", "page-1", 3, 3)).rejects.toBeInstanceOf(ConflictException);
    expect(tx.buildingPage.update).not.toHaveBeenCalled();
  });
});

describe("Building internal Page Link target validation", () => {
  it("collects unique internal target slugs from Link components", () => {
    const content = {
      schemaVersion: 1,
      root: { id: "root", type: "Section", props: {}, children: [
        { id: "link-a", type: "Link", props: { targetSlug: "help-center" }, children: [] },
        { id: "link-b", type: "Link", props: { targetSlug: "help-center" }, children: [] },
      ] },
    };
    expect(collectBuildingPageLinkTargets(content)).toEqual(["help-center"]);
  });

  it("rejects malformed or external Page Link targets", () => {
    const content = {
      schemaVersion: 1,
      root: { id: "root", type: "Section", props: {}, children: [
        { id: "link-a", type: "Link", props: { targetSlug: "https://example.com" }, children: [] },
      ] },
    };
    expect(() => collectBuildingPageLinkTargets(content)).toThrow(/internal Page slug/);
  });
});
