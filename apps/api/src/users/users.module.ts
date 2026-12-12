import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { PrismaModule } from "../prisma/prisma.module.js";
import { UsersController } from "./users.controller.js";
import { UsersService } from "./users.service.js";
import { AppearanceController } from "./appearance.controller.js";
import { AppearanceService } from "./appearance.service.js";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [UsersController, AppearanceController],
  providers: [UsersService, AppearanceService],
})
export class UsersModule {}
