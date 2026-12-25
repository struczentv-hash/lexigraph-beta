import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { PrismaModule } from "../prisma/prisma.module.js";
import { WorkspacesController } from "./workspaces.controller.js";
import { WorkspacesService } from "./workspaces.service.js";
import { TsvImportController } from "./tsv-import.controller.js";
import { TsvImportService } from "./tsv-import.service.js";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [WorkspacesController, TsvImportController],
  providers: [WorkspacesService, TsvImportService],
})
export class WorkspacesModule {}
