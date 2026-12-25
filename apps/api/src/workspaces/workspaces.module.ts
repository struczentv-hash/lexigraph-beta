import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { PrismaModule } from "../prisma/prisma.module.js";
import { WorkspacesController } from "./workspaces.controller.js";
import { WorkspacesService } from "./workspaces.service.js";
import { TsvImportController } from "./tsv-import.controller.js";
import { TsvImportService } from "./tsv-import.service.js";
import { VocabularyPacksController } from "./vocabulary-packs.controller.js";
import { VocabularyPacksService } from "./vocabulary-packs.service.js";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [WorkspacesController, TsvImportController, VocabularyPacksController],
  providers: [WorkspacesService, TsvImportService, VocabularyPacksService],
})
export class WorkspacesModule {}
