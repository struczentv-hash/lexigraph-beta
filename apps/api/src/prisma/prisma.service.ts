import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

const MAX_CONNECT_ATTEMPTS = 5;
const INITIAL_RETRY_DELAY_MS = 1_000;
const MAX_RETRY_DELAY_MS = 8_000;

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);
  private readonly databaseConfigured: boolean;
  private databaseReady = false;

  constructor() {
    const connectionString = process.env.DATABASE_URL?.trim();
    const adapter = new PrismaPg({
      ...(connectionString ? { connectionString } : {}),
      max: 5,
      connectionTimeoutMillis: 3_000,
      idleTimeoutMillis: 30_000,
    });

    super({ adapter });
    this.databaseConfigured = Boolean(connectionString);
  }

  onModuleInit(): void {
    if (!this.databaseConfigured) {
      this.logger.warn(
        "DATABASE_URL is not configured; the API will start but database readiness will remain unavailable.",
      );
      return;
    }

    // Do not block Nest startup on a sleeping or temporarily unavailable database.
    void this.connectWithRetry();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  async checkDatabaseReadiness(): Promise<boolean> {
    if (!this.databaseConfigured) {
      this.databaseReady = false;
      return false;
    }

    try {
      await this.$queryRaw`SELECT 1`;
      this.databaseReady = true;
      return true;
    } catch {
      this.databaseReady = false;
      return false;
    }
  }

  private async connectWithRetry(): Promise<void> {
    for (let attempt = 1; attempt <= MAX_CONNECT_ATTEMPTS; attempt += 1) {
      if (await this.checkDatabaseReadiness()) {
        this.logger.log("PostgreSQL connection is ready.");
        return;
      }

      this.logger.warn(
        `PostgreSQL is not ready (attempt ${attempt}/${MAX_CONNECT_ATTEMPTS}).`,
      );

      if (attempt < MAX_CONNECT_ATTEMPTS) {
        const delay = Math.min(
          INITIAL_RETRY_DELAY_MS * 2 ** (attempt - 1),
          MAX_RETRY_DELAY_MS,
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    this.logger.error(
      "PostgreSQL did not become ready during the initial retry window. The API remains available; readiness checks will continue probing the database.",
    );
  }
}
