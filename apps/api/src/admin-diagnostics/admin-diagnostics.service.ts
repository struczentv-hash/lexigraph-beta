import { BadRequestException, Injectable, ServiceUnavailableException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { PasswordHasher } from "../auth/password-hasher.service.js";

const PIN_PATTERN = /^[0-9]{4}$/;
const WINDOW_MS = 15 * 60 * 1000;
const INITIAL_LOCKOUT_MS = 15 * 60 * 1000;
const ESCALATED_LOCKOUT_MS = 60 * 60 * 1000;

@Injectable()
export class AdminDiagnosticsService {
  constructor(private readonly prisma: PrismaService, private readonly hasher: PasswordHasher) {}

  private pepper(): string {
    const value = process.env.ADMIN_DIAGNOSTIC_PIN_PEPPER?.trim() ?? "";
    if (value.length < 32) throw new ServiceUnavailableException("Admin diagnostic PIN is not configured.");
    return value;
  }

  async setPin(adminUserId: string, pin: unknown) {
    if (typeof pin !== "string" || !PIN_PATTERN.test(pin)) {
      throw new BadRequestException("PIN must contain exactly four ASCII digits.");
    }
    const pepper = this.pepper();
    const existing = await this.prisma.adminDiagnosticConfig.findUnique({ where: { id: 1 }, select: { id: true } });
    const pinHash = await this.hasher.hash(pepper + ":" + pin);
    await this.prisma.adminDiagnosticConfig.upsert({
      where: { id: 1 },
      create: { id: 1, adminUserId, pinHash },
      update: { adminUserId, pinHash, failedAttempts: 0, failedAttemptTimes: [], windowStartedAt: null, lockedUntil: null, lockoutCycles: 0 },
    });
    await this.prisma.adminDiagnosticAudit.create({
      data: { adminUserId, eventType: existing ? "PIN_CHANGED_OR_RESET" : "PIN_CONFIGURED", outcome: "SUCCESS" },
    });
    return { success: true };
  }

  async verifyPin(value: unknown): Promise<{ success: boolean }> {
    const config = await this.prisma.adminDiagnosticConfig.findUnique({ where: { id: 1 } });
    if (!config?.pinHash) return { success: false };
    const now = new Date();
    if (config.lockedUntil && config.lockedUntil > now) return { success: false };
    const pepper = process.env.ADMIN_DIAGNOSTIC_PIN_PEPPER?.trim() ?? "";
    const candidate = typeof value === "string" ? value : "";
    const validFormat = PIN_PATTERN.test(candidate);
    const matches = Boolean(pepper && validFormat && await this.hasher.verify(pepper + ":" + candidate, config.pinHash));

    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "AdminDiagnosticConfig" WHERE "id" = 1 FOR UPDATE`;
      const current = await tx.adminDiagnosticConfig.findUnique({ where: { id: 1 } });
      if (!current || current.pinHash !== config.pinHash) return { success: false };
      const currentTime = new Date();
      if (current.lockedUntil && current.lockedUntil > currentTime) return { success: false };
      if (matches) {
        await tx.adminDiagnosticConfig.update({
          where: { id: 1 },
          data: { failedAttempts: 0, failedAttemptTimes: [], windowStartedAt: null, lockedUntil: null, lockoutCycles: 0 },
        });
        await tx.adminDiagnosticAudit.create({
          data: { adminUserId: current.adminUserId, eventType: "PIN_VERIFICATION_SUCCEEDED", outcome: "SUCCESS" },
        });
        return { success: true };
      }
      const recentFailures = current.failedAttemptTimes.filter(
        timestamp => currentTime.getTime() - timestamp.getTime() < WINDOW_MS,
      );
      recentFailures.push(currentTime);
      const nextAttempts = recentFailures.length;
      if (nextAttempts >= 5) {
        const nextCycles = current.lockoutCycles + 1;
        await tx.adminDiagnosticConfig.update({
          where: { id: 1 },
          data: {
            failedAttempts: 0,
            failedAttemptTimes: [],
            windowStartedAt: null,
            lockedUntil: new Date(currentTime.getTime() + (nextCycles >= 2 ? ESCALATED_LOCKOUT_MS : INITIAL_LOCKOUT_MS)),
            lockoutCycles: nextCycles,
          },
        });
        await tx.adminDiagnosticAudit.create({
          data: { adminUserId: current.adminUserId, eventType: "PIN_LOCKOUT", outcome: nextCycles >= 2 ? "ESCALATED_1_HOUR" : "LOCKED_15_MINUTES" },
        });
      } else {
        await tx.adminDiagnosticConfig.update({
          where: { id: 1 },
          data: { failedAttempts: nextAttempts, failedAttemptTimes: recentFailures, windowStartedAt: recentFailures[0] ?? currentTime },
        });
      }
      await tx.adminDiagnosticAudit.create({
        data: { adminUserId: current.adminUserId, eventType: "PIN_VERIFICATION_FAILED", outcome: "FAILED" },
      });
      return { success: false };
    });
  }

  async getAdminSettings() {
    const config = await this.prisma.adminDiagnosticConfig.findUnique({
      where: { id: 1 },
      select: { pinHash: true, iconMediaAsset: { select: { id: true, version: true, status: true, visibility: true, publishedAt: true } } },
    });
    const pepper = process.env.ADMIN_DIAGNOSTIC_PIN_PEPPER?.trim() ?? "";
    return {
      pinConfigured: Boolean(config?.pinHash),
      pinAvailable: pepper.length >= 32,
      icon: config?.iconMediaAsset?.status === "ACTIVE" && config.iconMediaAsset.visibility === "PUBLIC" && config.iconMediaAsset.publishedAt
        ? { id: config.iconMediaAsset.id, version: config.iconMediaAsset.version }
        : null,
    };
  }

  async setIcon(adminUserId: string, assetId: string) {
    const asset = await this.prisma.mediaAsset.findUnique({
      where: { id: assetId },
      select: { id: true, source: true, category: true, status: true, visibility: true, publishedAt: true },
    });
    if (!asset || asset.source !== "SYSTEM" || asset.category !== "AVATAR" || asset.status !== "ACTIVE" || asset.visibility !== "PUBLIC" || !asset.publishedAt) {
      throw new BadRequestException("Choose a published system image.");
    }
    await this.prisma.adminDiagnosticConfig.upsert({
      where: { id: 1 },
      create: { adminUserId, pinHash: null, iconMediaAssetId: assetId },
      update: { adminUserId, iconMediaAssetId: assetId },
    });
    await this.prisma.adminDiagnosticAudit.create({
      data: { adminUserId, eventType: "REVIEW_ICON_UPDATED", outcome: "SUCCESS" },
    });
    return { success: true };
  }

  async publicIcon() {
    const config = await this.prisma.adminDiagnosticConfig.findUnique({
      where: { id: 1 },
      select: { iconMediaAsset: { select: { id: true, version: true, status: true, visibility: true, publishedAt: true } } },
    });
    const asset = config?.iconMediaAsset;
    if (!asset || asset.status !== "ACTIVE" || asset.visibility !== "PUBLIC" || !asset.publishedAt) return { icon: null };
    return { icon: { id: asset.id, version: asset.version } };
  }
}
