import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module.js";
import { DomainModule } from "./domain/domain.module.js";
import { HealthModule } from "./health/health.module.js";
import { UsersModule } from "./users/users.module.js";

@Module({ imports: [AuthModule, DomainModule, HealthModule, UsersModule] })
export class AppModule {}
