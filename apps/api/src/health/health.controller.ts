import {
  Controller,
  Get,
  Header,
  ServiceUnavailableException,
} from "@nestjs/common";
import { PrismaService, type DatabaseReadinessState } from "../prisma/prisma.service.js";

type ReadinessResponse = {
  status: "READY";
  service: "lexigraph-api";
  dependencies: { database: "READY" };
};

@Controller("health")
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  getHealth(): { status: "ok"; service: "lexigraph-api" } {
    return { status: "ok", service: "lexigraph-api" };
  }

  @Get("ready")
  @Header("Cache-Control", "no-store")
  async getReadiness(): Promise<ReadinessResponse> {
    let state = this.prisma.getReadinessState();

    if (state === "INITIALIZING" || state === "FATAL_ERROR") {
      this.throwUnavailable(state);
    }

    const databaseReady = await this.prisma.checkDatabaseReadiness();
    state = this.prisma.getReadinessState();

    if (databaseReady && state === "READY") {
      return {
        status: "READY",
        service: "lexigraph-api",
        dependencies: { database: "READY" },
      };
    }

    this.throwUnavailable(state === "FATAL_ERROR" ? "FATAL_ERROR" : "TEMPORARILY_UNAVAILABLE");
  }

  private throwUnavailable(state: Exclude<DatabaseReadinessState, "READY">): never {
    if (state === "INITIALIZING") {
      throw new ServiceUnavailableException({
        status: "INITIALIZING",
        service: "lexigraph-api",
        dependencies: { database: "INITIALIZING" },
      });
    }

    if (state === "FATAL_ERROR") {
      throw new ServiceUnavailableException({
        status: "FATAL_ERROR",
        service: "lexigraph-api",
        dependencies: { database: "ERROR" },
        error: { code: "INITIALIZATION_FAILED" },
      });
    }

    throw new ServiceUnavailableException({
      status: "TEMPORARILY_UNAVAILABLE",
      service: "lexigraph-api",
      dependencies: { database: "UNAVAILABLE" },
    });
  }
}
