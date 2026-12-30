import { Module } from "@nestjs/common";
import { AiModule } from "./ai/ai.module.js";
import { AuthModule } from "./auth/auth.module.js";
import { AccountLifecycleModule } from "./account-lifecycle/account-lifecycle.module.js";
import { AdminDiagnosticsModule } from "./admin-diagnostics/admin-diagnostics.module.js";
import { DomainModule } from "./domain/domain.module.js";
import { HealthModule } from "./health/health.module.js";
import { MediaModule } from "./media/media.module.js";
import { ObjectStorageModule } from "./storage/object-storage.module.js";
import { UsersModule } from "./users/users.module.js";
import { WorkspacesModule } from "./workspaces/workspaces.module.js";
import { BuildingModule } from "./building/building.module.js";

@Module({
  imports: [
    AccountLifecycleModule,
    AdminDiagnosticsModule,
    AiModule,
    AuthModule,
    DomainModule,
    HealthModule,
    MediaModule,
    ObjectStorageModule,
    UsersModule,
    WorkspacesModule,
    BuildingModule,
  ],
})
export class AppModule {}
