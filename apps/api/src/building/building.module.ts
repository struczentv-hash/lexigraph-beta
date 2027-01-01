import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { PrismaModule } from "../prisma/prisma.module.js";
import { BuildingApplicationController, BuildingController, BuildingPublicController } from "./building.controller.js";
import { BuildingService } from "./building.service.js";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [BuildingController, BuildingPublicController, BuildingApplicationController],
  providers: [BuildingService],
})
export class BuildingModule {}
