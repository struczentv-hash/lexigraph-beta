import { describe, expect, it, vi } from "vitest";
import { AppearanceService, DEFAULT_APPEARANCE } from "./appearance.service.js";
import { PrismaService } from "../prisma/prisma.service.js";
describe("AppearanceService", () => {
  it("returns safe defaults when no preference has been saved", async () => {
    const prisma = { user: { findUnique: vi.fn().mockResolvedValue({ appearance: null }) } } as unknown as PrismaService;
    await expect(new AppearanceService(prisma).get("user-1")).resolves.toEqual(DEFAULT_APPEARANCE);
  });
  it("normalizes stored values and ignores unknown legacy keys", async () => {
    const prisma = { user: { findUnique: vi.fn().mockResolvedValue({ appearance: { mode: "light", accentColor: "#38BDF8", ignored: true } }) } } as unknown as PrismaService;
    await expect(new AppearanceService(prisma).get("user-1")).resolves.toEqual({ mode: "light", accentColor: "#38bdf8" });
  });
  it("persists preferences against the authenticated user id", async () => {
    const update = vi.fn().mockResolvedValue({ appearance: { mode: "light", accentColor: "#38bdf8" } });
    const prisma = { user: { update } } as unknown as PrismaService;
    const service = new AppearanceService(prisma);
    const value = { mode: "light" as const, accentColor: "#38bdf8" };
    await expect(service.update("owner-1", value)).resolves.toEqual(value);
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "owner-1" }, data: { appearance: value } }));
  });
});
