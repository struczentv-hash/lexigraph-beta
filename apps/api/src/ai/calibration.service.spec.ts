import { BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { CalibrationService } from "./calibration.service.js";
const user = { id: "user-a", username: "A", role: "USER" as const, sessionId: "session-a" };
const admin = { id: "admin", username: "Admin", role: "ADMIN" as const, sessionId: "admin-session" };
function harness() {
  const prisma = { calibrationExample: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() } };
  return { service: new CalibrationService(prisma as never), prisma };
}
const example = (id: string, score = 91) => ({ id, leftItem: "angry", rightItem: "furious", score, round: 1, notes: null });
describe("CalibrationService — shared global examples", () => {
  it("allows authenticated accounts to read the same global collection", async () => {
    const { service, prisma } = harness(); prisma.calibrationExample.findMany.mockResolvedValue([example("e1")]);
    await expect(service.list()).resolves.toHaveLength(1);
    expect(prisma.calibrationExample.findMany).toHaveBeenCalledWith({ orderBy: [{ round: "asc" }, { createdAt: "asc" }, { id: "asc" }] });
  });
  it("allows ADMIN to create, update, and delete global examples", async () => {
    const { service, prisma } = harness(); prisma.calibrationExample.create.mockResolvedValue(example("e1"));
    await expect(service.create(admin, { leftItem: "angry", rightItem: "furious", score: 91 })).resolves.toMatchObject({ id: "e1", score: 91 });
    prisma.calibrationExample.findUnique.mockResolvedValue(example("e1")); prisma.calibrationExample.update.mockResolvedValue(example("e1", 85));
    await expect(service.update(admin, "e1", { score: 85 })).resolves.toMatchObject({ score: 85 });
    prisma.calibrationExample.delete.mockResolvedValue(example("e1"));
    await expect(service.delete(admin, "e1")).resolves.toEqual({ success: true });
  });
  it("prevents USER accounts from managing shared examples", async () => {
    const { service, prisma } = harness();
    await expect(service.create(user, { leftItem: "a", rightItem: "b", score: 50 })).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.update(user, "e1", { score: 20 })).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.delete(user, "e1")).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.calibrationExample.create).not.toHaveBeenCalled(); expect(prisma.calibrationExample.findUnique).not.toHaveBeenCalled();
  });
  it("validates score, round, and pair values", async () => {
    const { service, prisma } = harness();
    await expect(service.create(admin, { leftItem: "a", rightItem: "b", score: 101 })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.create(admin, { leftItem: "a", rightItem: "b", score: 0, round: 0 })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.create(admin, { leftItem: " ", rightItem: "b", score: 0 })).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.calibrationExample.create).not.toHaveBeenCalled();
  });
  it("returns not found for missing records", async () => {
    const { service, prisma } = harness(); prisma.calibrationExample.findUnique.mockResolvedValue(null);
    await expect(service.get("missing")).rejects.toBeInstanceOf(NotFoundException);
  });
});
