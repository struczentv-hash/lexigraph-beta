import { ForbiddenException, BadRequestException } from "@nestjs/common";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { ChangeHistoryService } from "./change-history.service.js";

describe("ChangeHistoryService", () => {
  const rows = [
    { id: "10000000-0000-4000-8000-000000000001", userId: "20000000-0000-4000-8000-000000000001", createdAt: new Date("2026-12-13T10:00:00Z") },
    { id: "10000000-0000-4000-8000-000000000002", userId: "20000000-0000-4000-8000-000000000002", createdAt: new Date("2026-12-13T09:00:00Z") },
  ];
  const prisma = { changeHistory: { findMany: vi.fn() } };
  const service = new ChangeHistoryService(prisma as never);
  const userA = { id: rows[0].userId, username: "alpha", role: "USER" as const, sessionId: "session-a" };
  const admin = { id: "20000000-0000-4000-8000-000000000003", username: "admin", role: "ADMIN" as const, sessionId: "session-admin" };

  beforeEach(() => { vi.clearAllMocks(); prisma.changeHistory.findMany.mockResolvedValue(rows); });

  it("scopes USER history to the authenticated owner and uses stable newest-first pagination", async () => {
    const result = await service.list(userA, { limit: 1 });
    expect(prisma.changeHistory.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: userA.id },
      take: 2,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: { user: { select: { username: true } } },
    }));
    expect(result.items).toHaveLength(1);
    expect(result.nextCursor).toBe(rows[0].id);
  });

  it("prevents USER from requesting another account's history", async () => {
    await expect(service.list(userA, { userId: rows[1].userId })).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.changeHistory.findMany).not.toHaveBeenCalled();
  });

  it("allows ADMIN to inspect all history or filter to one owner", async () => {
    await service.list(admin, { limit: 20 });
    expect(prisma.changeHistory.findMany).toHaveBeenLastCalledWith(expect.objectContaining({ where: {} }));
    await service.list(admin, { userId: userA.id, limit: 20 });
    expect(prisma.changeHistory.findMany).toHaveBeenLastCalledWith(expect.objectContaining({ where: { userId: userA.id } }));
  });

  it("rejects invalid limits and cursors", async () => {
    await expect(service.list(userA, { limit: 101 })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.list(userA, { cursor: "not-a-uuid" })).rejects.toBeInstanceOf(BadRequestException);
  });
});
