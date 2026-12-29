import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { PrismaModule } from "../prisma/prisma.module.js";
import { AdminDiagnosticsController, PublicAdminDiagnosticsController } from "./admin-diagnostics.controller.js";
import { AdminDiagnosticsService } from "./admin-diagnostics.service.js";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [AdminDiagnosticsController, PublicAdminDiagnosticsController],
  providers: [AdminDiagnosticsService],
})
export class AdminDiagnosticsModule {}
