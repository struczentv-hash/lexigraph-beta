import { BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { CalibrationService } from "./calibration.service.js";

const user = { id: "user-a", username: "A", role: "USER" as const, sessionId: "session-a" };
const other = { id: "user-b", username: "B", role: "USER" as const, sessionId: "session-b" };
const admin = { id: "admin", username: "Admin", role: "ADMIN" as const, sessionId: "admin-session" };
function harness() {
  const prisma = { calibrationExample: {
    findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn(),
  } };
  return { service: new CalibrationService(prisma as never), prisma };
}
const example = (id: string, userId = user.id, score = 91) => ({
  id, userId, leftItem: "angry", rightItem: "furious", score, round: 1, notes: null,
});

describe("CalibrationService", () => {
  it("creates user-owned calibration evidence with optional metadata", async () => {
    const { service, prisma } = harness();
    prisma.calibrationExample.create.mockResolvedValue(example("e1"));
    await expect(service.create(user, {
      leftItem: "angry", rightItem: "furious", score: 91,
    })).resolves.toMatchObject({ id: "e1", userId: user.id });
  });
  it("validates score and round ranges", async () => {
    const { service, prisma } = harness();
    await expect(service.create(user, { leftItem: "a", rightItem: "b", score: 101 }))
      .rejects.toBeInstanceOf(BadRequestException);
    await expect(service.create(user, { leftItem: "a", rightItem: "b", score: 0, round: 0 }))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.calibrationExample.create).not.toHaveBeenCalled();
  });
  it("prevents USER access to another user's calibration data", async () => {
    const { service, prisma } = harness();
    await expect(service.create(user, {
      userId: other.id, leftItem: "a", rightItem: "b", score: 50,
    })).rejects.toBeInstanceOf(ForbiddenException);
    prisma.calibrationExample.findUnique.mockResolvedValue(example("e1", other.id));
    await expect(service.get(user, "e1")).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.list(user, other.id)).rejects.toBeInstanceOf(ForbiddenException);
  });
  it("allows ADMIN access across users and scopes when requested", async () => {
    const { service, prisma } = harness();
    prisma.calibrationExample.findUnique.mockResolvedValue(example("e1", other.id));
    await expect(service.get(admin, "e1")).resolves.toMatchObject({ userId: other.id });
    prisma.calibrationExample.findMany.mockResolvedValue([example("e1", other.id)]);
    await expect(service.list(admin, other.id)).resolves.toHaveLength(1);
    expect(prisma.calibrationExample.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: other.id },
    }));
  });
  it("updates permitted fields but rejects missing records", async () => {
    const { service, prisma } = harness();
    prisma.calibrationExample.findUnique.mockResolvedValue(example("e1"));
    prisma.calibrationExample.update.mockResolvedValue(example("e1", user.id, 85));
    await expect(service.update(user, "e1", { score: 85 })).resolves.toMatchObject({ score: 85 });
    expect(prisma.calibrationExample.update).toHaveBeenCalledWith({
      where: { id: "e1" }, data: { score: 85 },
    });
    prisma.calibrationExample.findUnique.mockResolvedValue(null);
    await expect(service.update(user, "missing", { score: 20 })).rejects.toBeInstanceOf(NotFoundException);
  });
  it("deletes only an authorized record", async () => {
    const { service, prisma } = harness();
    prisma.calibrationExample.findUnique.mockResolvedValue(example("e1"));
    prisma.calibrationExample.delete.mockResolvedValue(example("e1"));
    await expect(service.delete(user, "e1")).resolves.toEqual({ success: true });
  });
});
