import { describe, expect, it, vi } from "vitest";
import { BuildingService } from "./building.service.js";

const PAGE_ID = "a3f3c8d1-62c1-4b0d-9e9f-2d2b3f8a7c11";
const content = { schemaVersion: 1, root: { id: "root", type: "Section", props: {}, children: [
  { id: "runtime", type: "ApplicationRegion", props: { regionKey: "VOCABULARY" }, children: [] },
] } };

function prismaMock() {
  const prisma: any = {
    buildingPage: { findUnique: vi.fn(), findMany: vi.fn(), updateMany: vi.fn().mockResolvedValue({ count: 0 }), update: vi.fn() },
    buildingPublishedVersion: { findUnique: vi.fn() },
  };
  prisma.$transaction = vi.fn(async (callback: (tx: any) => Promise<unknown>) => callback(prisma));
  return prisma;
}

describe("BuildingService Application Page bindings", () => {
  it("binds only an existing exact Page with a Draft and matching active Published Version", async () => {
    const prisma = prismaMock();
    const page = { id: PAGE_ID, title: "Vocabulary Shell", slug: "vocabulary-shell", activeVersionNumber: 1, applicationPageKey: null, draft: { id: "draft-a", pageId: PAGE_ID, revision: 2, content } };
    prisma.buildingPage.findUnique.mockResolvedValueOnce(page).mockResolvedValueOnce({ applicationPageKey: null });
    prisma.buildingPublishedVersion.findUnique.mockResolvedValue({ content, versionNumber: 1, contentHash: "hash" });
    prisma.buildingPage.update.mockResolvedValue({ ...page, applicationPageKey: "VOCABULARY" });
    const service = new BuildingService(prisma as never);

    const result = await service.bindApplicationPage("VOCABULARY", PAGE_ID);

    expect(result).toMatchObject({ key: "VOCABULARY", page: { id: PAGE_ID, applicationPageKey: "VOCABULARY" } });
    expect(prisma.buildingPage.updateMany).toHaveBeenCalledWith({ where: { applicationPageKey: "VOCABULARY", id: { not: PAGE_ID } }, data: { applicationPageKey: null } });
    expect(prisma.buildingPage.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: PAGE_ID }, data: { applicationPageKey: "VOCABULARY" } }));
  });

  it("refuses to bind a Page without an existing Draft and never creates one", async () => {
    const prisma = prismaMock();
    prisma.buildingPage.findUnique.mockResolvedValue({ id: PAGE_ID, activeVersionNumber: 1, draft: null });
    const service = new BuildingService(prisma as never);
    await expect(service.bindApplicationPage("VOCABULARY", PAGE_ID)).rejects.toThrow(/existing Draft/);
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(prisma.buildingPage.update).not.toHaveBeenCalled();
  });

  it("rejects a Draft whose protected region belongs to a different application destination", async () => {
    const prisma = prismaMock();
    const wrongContent = { ...content, root: { ...content.root, children: [{ id: "runtime", type: "ApplicationRegion", props: { regionKey: "GRAPH" }, children: [] }] } };
    prisma.buildingPage.findUnique.mockResolvedValue({ id: PAGE_ID, activeVersionNumber: 1, draft: { id: "draft-a", pageId: PAGE_ID, revision: 1, content: wrongContent } });
    const service = new BuildingService(prisma as never);
    await expect(service.bindApplicationPage("VOCABULARY", PAGE_ID)).rejects.toThrow(/bound application Page key/);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});