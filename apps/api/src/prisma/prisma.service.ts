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

export type DatabaseReadinessState =
  | "INITIALIZING"
  | "READY"
  | "TEMPORARILY_UNAVAILABLE"
  | "FATAL_ERROR";

export function isValidPostgresConnectionString(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "postgres:" || url.protocol === "postgresql:") &&
      url.hostname.length > 0
    );
  } catch {
    return false;
  }
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);
  private readonly databaseConfigured: boolean;
  private readonly databaseConfigurationValid: boolean;
  private readinessState: DatabaseReadinessState = "INITIALIZING";

  constructor() {
    const connectionString = process.env.DATABASE_URL?.trim() ?? "";
    const databaseConfigured = connectionString.length > 0;
    const databaseConfigurationValid =
      !databaseConfigured || isValidPostgresConnectionString(connectionString);
    const adapter = new PrismaPg({
      ...(databaseConfigured && databaseConfigurationValid
        ? { connectionString }
        : {}),
      max: 5,
      connectionTimeoutMillis: 3_000,
      idleTimeoutMillis: 30_000,
    });

    super({ adapter });
    this.databaseConfigured = databaseConfigured;
    this.databaseConfigurationValid = databaseConfigurationValid;
  }

  onModuleInit(): void {
    if (!this.databaseConfigured) {
      this.readinessState = "TEMPORARILY_UNAVAILABLE";
      this.logger.warn(
        "DATABASE_URL is not configured; the API will start but database readiness will remain unavailable.",
      );
      return;
    }

    if (!this.databaseConfigurationValid) {
      this.readinessState = "FATAL_ERROR";
      this.logger.error(
        "DATABASE_URL has an invalid PostgreSQL connection URL configuration.",
      );
      return;
    }

    this.readinessState = "INITIALIZING";
    void this.connectWithRetry();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  getReadinessState(): DatabaseReadinessState {
    return this.readinessState;
  }

  async checkDatabaseReadiness(): Promise<boolean> {
    if (this.readinessState === "FATAL_ERROR") return false;

    if (!this.databaseConfigured || !this.databaseConfigurationValid) {
      this.readinessState = "TEMPORARILY_UNAVAILABLE";
      return false;
    }

    try {
      await this.$queryRaw`SELECT 1`;
      this.readinessState = "READY";
      return true;
    } catch {
      this.readinessState = "TEMPORARILY_UNAVAILABLE";
      return false;
    }
  }

  private async connectWithRetry(): Promise<void> {
    for (let attempt = 1; attempt <= MAX_CONNECT_ATTEMPTS; attempt += 1) {
      if (await this.checkDatabaseReadiness()) {
        this.logger.log("PostgreSQL connection is ready.");
        return;
      }

      if (this.readinessState === "FATAL_ERROR") return;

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
