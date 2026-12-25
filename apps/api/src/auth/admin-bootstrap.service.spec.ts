import { ConflictException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { PrismaService } from "../prisma/prisma.service.js";
import { PasswordHasher } from "./password-hasher.service.js";
import { AdminBootstrapService } from "./admin-bootstrap.service.js";

function createHarness(existingAdmin: { id: string } | null = null) {
  const tx = {
    $queryRaw: vi.fn(),
    workspace: { create: vi.fn().mockResolvedValue({ id: "workspace-id" }) },
    user: {
      findFirst: vi.fn().mockResolvedValue(existingAdmin),
      create: vi.fn().mockResolvedValue({
        id: "admin-id",
        username: "root",
        role: "ADMIN",
        createdAt: new Date("2026-12-10T00:00:00.000Z"),
      }),
    },
  };
  const prisma = {
    user: { findFirst: vi.fn().mockResolvedValue(existingAdmin) },
    $transaction: vi.fn(async (operation: (client: typeof tx) => unknown) =>
      operation(tx),
    ),
  } as unknown as PrismaService;
  const passwordHasher = {
    hash: vi.fn().mockResolvedValue("$argon2id$test-hash"),
  } as unknown as PasswordHasher;

  return {
    service: new AdminBootstrapService(prisma, passwordHasher),
    tx,
    passwordHasher,
    prisma,
  };
}

describe("AdminBootstrapService", () => {
  it("reports whether the initial ADMIN setup is required", async () => {
    const empty = createHarness();
    await expect(empty.service.getSetupStatus()).resolves.toEqual({ adminExists: false });
    expect((empty.prisma.user.findFirst as ReturnType<typeof vi.fn>)).toHaveBeenCalledWith({
      where: { role: "ADMIN" },
      select: { id: true },
    });

    const initialized = createHarness({ id: "admin-id" });
    await expect(initialized.service.getSetupStatus()).resolves.toEqual({ adminExists: true });
  });

  it("creates the first ADMIN with an Argon2id hash inside a serialized transaction", async () => {
    const { service, tx, passwordHasher } = createHarness();

    await expect(
      service.createInitialAdmin(" root ", "a secure password"),
    ).resolves.toMatchObject({
      id: "admin-id",
      username: "root",
      role: "ADMIN",
    });

    expect(passwordHasher.hash).toHaveBeenCalledWith("a secure password");
    expect(tx.user.findFirst).toHaveBeenCalledTimes(1);
    expect(tx.$queryRaw).toHaveBeenCalledOnce();
    expect((service as unknown as { prisma: PrismaService }).prisma.user.findFirst).toHaveBeenCalledOnce();
    expect(tx.user.findFirst).toHaveBeenCalledWith({
      where: { role: "ADMIN" },
      select: { id: true },
    });
    expect(tx.workspace.create).toHaveBeenCalledWith({ data: { id: expect.any(String), userId: expect.any(String), name: "My Workspace" } });
    expect(tx.user.create).toHaveBeenCalledWith({
      data: {
        id: expect.any(String),
        username: "root",
        passwordHash: "$argon2id$test-hash",
        role: "ADMIN",
        defaultWorkspaceId: expect.any(String),
      },
      select: {
        id: true,
        username: true,
        role: true,
        createdAt: true,
      },
    });
  });

  it("refuses to create a second ADMIN", async () => {
    const { service, tx, passwordHasher } = createHarness({ id: "existing-admin" });

    await expect(
      service.createInitialAdmin("another", "a secure password"),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(tx.user.create).not.toHaveBeenCalled();
    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(tx.$queryRaw).not.toHaveBeenCalled();
  });

  it("enforces the approved username and password length limits", async () => {
    const { service, tx, passwordHasher } = createHarness();

    await expect(service.createInitialAdmin(" ", "a secure password"))
      .rejects.toThrow();
    await expect(service.createInitialAdmin("root", "short"))
      .rejects.toThrow();
    await expect(service.createInitialAdmin("root", "x".repeat(129)))
      .rejects.toThrow();

    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(tx.user.create).not.toHaveBeenCalled();
  });
});
