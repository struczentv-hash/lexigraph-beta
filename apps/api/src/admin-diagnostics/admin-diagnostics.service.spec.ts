import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminDiagnosticsService } from "./admin-diagnostics.service.js";

describe("AdminDiagnosticsService", () => {
  const now = new Date("2026-12-29T12:00:00.000Z");
  let config: any;
  let tx: any;
  let prisma: any;
  let hasher: any;
  let service: AdminDiagnosticsService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
    process.env.ADMIN_DIAGNOSTIC_PIN_PEPPER = "a".repeat(48);
    config = {
      id: 1,
      adminUserId: "00000000-0000-4000-8000-000000000001",
      pinHash: "argon-hash",
      failedAttempts: 0,
      failedAttemptTimes: [],
      windowStartedAt: null,
      lockedUntil: null,
      lockoutCycles: 0,
    };
    tx = {
      $queryRaw: vi.fn(),
      adminDiagnosticConfig: {
        findUnique: vi.fn(async () => ({ ...config })),
        update: vi.fn(async ({ data }: any) => { config = { ...config, ...data }; return config; }),
      },
      adminDiagnosticAudit: { create: vi.fn(async () => ({})) },
    };
    prisma = {
      adminDiagnosticConfig: {
        findUnique: vi.fn(async () => ({ ...config })),
        upsert: vi.fn(async ({ create, update }: any) => { config = { ...config, ...(create ?? {}), ...(update ?? {}) }; return config; }),
        update: vi.fn(async () => config),
      },
      adminDiagnosticAudit: { create: vi.fn(async () => ({})) },
      mediaAsset: { findUnique: vi.fn() },
      $transaction: vi.fn(async (callback: (value: any) => Promise<unknown>) => callback(tx)),
    };
    hasher = { hash: vi.fn(async () => "argon-hash"), verify: vi.fn(async () => false) };
    service = new AdminDiagnosticsService(prisma, hasher);
  });

  afterEach(() => {
    vi.useRealTimers();
    delete process.env.ADMIN_DIAGNOSTIC_PIN_PEPPER;
  });

  it("stores only an Argon2id verifier derived with the server pepper", async () => {
    await service.setPin(config.adminUserId, "0042");
    expect(hasher.hash).toHaveBeenCalledWith("".concat("a".repeat(48), ":0042"));
    expect(prisma.adminDiagnosticConfig.upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 1 },
      create: expect.objectContaining({ adminUserId: config.adminUserId, pinHash: "argon-hash" }),
    }));
  });

  it("rejects PINs that are not exactly four ASCII digits", async () => {
    await expect(service.setPin(config.adminUserId, "１２３４")).rejects.toThrow();
    await expect(service.setPin(config.adminUserId, "123")).rejects.toThrow();
    expect(hasher.hash).not.toHaveBeenCalled();
  });

  it("counts failures inside the rolling 15-minute window and locks after five", async () => {
    for (let attempt = 0; attempt < 4; attempt += 1) await service.verifyPin("9999");
    expect(config.failedAttempts).toBe(4);
    vi.setSystemTime(new Date(now.getTime() + 60_000));
    await service.verifyPin("9999");
    expect(config.lockedUntil?.getTime()).toBe(now.getTime() + 60_000 + 15 * 60 * 1000);
    expect(config.failedAttemptTimes).toEqual([]);
  });

  it("escalates a repeated lockout cycle to one hour", async () => {
    config.lockoutCycles = 1;
    for (let attempt = 0; attempt < 5; attempt += 1) await service.verifyPin("9999");
    expect(config.lockedUntil?.getTime()).toBe(now.getTime() + 60 * 60 * 1000);
  });

  it("clears every rolling failure timestamp when an Admin resets the PIN", async () => {
    config.failedAttempts = 4;
    config.failedAttemptTimes = [new Date(now.getTime() - 1000), new Date(now.getTime() - 2000)];
    config.windowStartedAt = new Date(now.getTime() - 2000);
    config.lockedUntil = new Date(now.getTime() + 60_000);
    config.lockoutCycles = 1;
    await service.setPin(config.adminUserId, "7319");
    expect(config.failedAttempts).toBe(0);
    expect(config.failedAttemptTimes).toEqual([]);
    expect(config.windowStartedAt).toBeNull();
    expect(config.lockedUntil).toBeNull();
    expect(config.lockoutCycles).toBe(0);
  });

  it("fails closed when the server pepper is missing or too short", async () => {
    delete process.env.ADMIN_DIAGNOSTIC_PIN_PEPPER;
    await expect(service.setPin(config.adminUserId, "1234")).rejects.toThrow();
    expect(hasher.hash).not.toHaveBeenCalled();
    expect(await service.verifyPin("1234")).toEqual({ success: false });
    expect(hasher.verify).not.toHaveBeenCalled();
  });

  it("allows the shared image to be configured before any PIN exists", async () => {
    prisma.adminDiagnosticConfig.findUnique.mockResolvedValueOnce(null);
    prisma.mediaAsset.findUnique.mockResolvedValue({
      id: "00000000-0000-4000-8000-000000000002",
      source: "SYSTEM",
      category: "AVATAR",
      status: "ACTIVE",
      visibility: "PUBLIC",
      publishedAt: now,
    });
    await service.setIcon(config.adminUserId, "00000000-0000-4000-8000-000000000002");
    expect(prisma.adminDiagnosticConfig.upsert).toHaveBeenCalledWith({
      where: { id: 1 },
      create: {
        adminUserId: config.adminUserId,
        pinHash: null,
        iconMediaAssetId: "00000000-0000-4000-8000-000000000002",
      },
      update: {
        adminUserId: config.adminUserId,
        iconMediaAssetId: "00000000-0000-4000-8000-000000000002",
      },
    });
  });

  it("reports PIN readiness without exposing the server pepper", async () => {
    const available = await service.getAdminSettings();
    expect(available).toMatchObject({ pinConfigured: true, pinAvailable: true });
    expect(available).not.toHaveProperty("pepper");
    delete process.env.ADMIN_DIAGNOSTIC_PIN_PEPPER;
    const unavailable = await service.getAdminSettings();
    expect(unavailable.pinAvailable).toBe(false);
    expect(unavailable).not.toHaveProperty("pepper");
  });

  it("does not verify a missing PIN hash", async () => {
    config.pinHash = null;
    expect(await service.verifyPin("1234")).toEqual({ success: false });
    expect(hasher.verify).not.toHaveBeenCalled();
  });

  it("returns success only for a matching PIN and clears lockout history", async () => {
    hasher.verify.mockResolvedValue(true);
    config.failedAttempts = 3;
    config.failedAttemptTimes = [new Date(now.getTime() - 1000)];
    config.lockoutCycles = 1;
    const result = await service.verifyPin("0042");
    expect(result).toEqual({ success: true });
    expect(config.failedAttempts).toBe(0);
    expect(config.failedAttemptTimes).toEqual([]);
    expect(config.lockoutCycles).toBe(0);
  });
});
