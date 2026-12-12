import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { PrismaModule } from "../prisma/prisma.module.js";
import { CalibrationController } from "./calibration.controller.js";
import { CalibrationService } from "./calibration.service.js";
import { AIJobsController } from "./ai-jobs.controller.js";
import { AIProposalsController } from "./ai-proposals.controller.js";
import { AIJobsService } from "./ai-jobs.service.js";
import { GeminiProvider } from "./gemini.provider.js";
import { AIProposalsService } from "./ai-proposals.service.js";
import { AIJobsWorker } from "./ai-jobs.worker.js";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [CalibrationController, AIJobsController, AIProposalsController],
  providers: [CalibrationService, AIJobsService, AIProposalsService, GeminiProvider, AIJobsWorker],
  exports: [GeminiProvider, AIProposalsService],
})
export class AiModule {}
