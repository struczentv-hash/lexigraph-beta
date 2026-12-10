import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module.js";
import { AccessTokenService } from "./access-token.service.js";
import { AuthController } from "./auth.controller.js";
import { AuthGuard } from "./auth.guard.js";
import { AuthService } from "./auth.service.js";
import { PasswordHasher } from "./password-hasher.service.js";
import { SessionMaintenanceService } from "./session-maintenance.service.js";

@Module({
  imports: [PrismaModule],
  controllers: [AuthController],
  providers: [
    AccessTokenService,
    AuthGuard,
    AuthService,
    PasswordHasher,
    SessionMaintenanceService,
  ],
  exports: [AuthGuard, AccessTokenService],
})
export class AuthModule {}
