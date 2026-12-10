import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";

const SESSION_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class SessionMaintenanceService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SessionMaintenanceService.name);
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    void this.cleanup();
    this.timer = setInterval(() => void this.cleanup(), CLEANUP_INTERVAL_MS);
    this.timer.unref?.();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async cleanup(): Promise<void> {
    const cutoff = new Date(Date.now() - SESSION_RETENTION_MS);
    try {
      const result = await this.prisma.authSession.deleteMany({
        where: {
          OR: [
            { expiresAt: { lt: cutoff } },
            { revokedAt: { lt: cutoff } },
          ],
        },
      });
      if (result.count > 0) {
        this.logger.log(`Removed ${result.count} expired or revoked authentication sessions.`);
      }
    } catch (error) {
      this.logger.warn(
        `Authentication session cleanup failed; it will be retried on the next scheduled run. ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  }
}
