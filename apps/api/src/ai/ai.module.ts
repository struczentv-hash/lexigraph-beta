import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { PrismaModule } from "../prisma/prisma.module.js";
import { CalibrationController } from "./calibration.controller.js";
import { CalibrationService } from "./calibration.service.js";
import { AIJobsController } from "./ai-jobs.controller.js";
import { AIJobsService } from "./ai-jobs.service.js";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [CalibrationController, AIJobsController],
  providers: [CalibrationService, AIJobsService],
})
export class AiModule {}
