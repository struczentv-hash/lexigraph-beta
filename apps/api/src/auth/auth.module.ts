import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module.js";
import { AccessTokenService } from "./access-token.service.js";
import { AuthController } from "./auth.controller.js";
import { AuthGuard } from "./auth.guard.js";
import { AuthService } from "./auth.service.js";
import { AuthorizationService } from "./authorization.service.js";
import { RolesGuard } from "./roles.guard.js";
import { PasswordHasher } from "./password-hasher.service.js";
import { SessionMaintenanceService } from "./session-maintenance.service.js";
import { AdminBootstrapService } from "./admin-bootstrap.service.js";

@Module({
  imports: [PrismaModule],
  controllers: [AuthController],
  providers: [
    AccessTokenService,
    AdminBootstrapService,
    AuthGuard,
    AuthService,
    AuthorizationService,
    PasswordHasher,
    RolesGuard,
    SessionMaintenanceService,
  ],
  exports: [AuthGuard, AccessTokenService, AuthService, AuthorizationService, PasswordHasher, RolesGuard],
})
export class AuthModule {}
