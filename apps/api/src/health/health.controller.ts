import {
  Controller,
  Get,
  ServiceUnavailableException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";

@Controller("health")
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  getHealth(): { status: "ok"; service: "lexigraph-api" } {
    return { status: "ok", service: "lexigraph-api" };
  }

  @Get("ready")
  async getReadiness(): Promise<{
    status: "ok";
    service: "lexigraph-api";
    dependencies: { database: "ok" };
  }> {
    const databaseReady = await this.prisma.checkDatabaseReadiness();

    if (!databaseReady) {
      throw new ServiceUnavailableException("Database is not ready.");
    }

    return {
      status: "ok",
      service: "lexigraph-api",
      dependencies: { database: "ok" },
    };
  }
}
