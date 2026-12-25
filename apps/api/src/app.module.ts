import { Module } from "@nestjs/common";
import { AiModule } from "./ai/ai.module.js";
import { AuthModule } from "./auth/auth.module.js";
import { AccountLifecycleModule } from "./account-lifecycle/account-lifecycle.module.js";
import { DomainModule } from "./domain/domain.module.js";
import { HealthModule } from "./health/health.module.js";
import { MediaModule } from "./media/media.module.js";
import { ObjectStorageModule } from "./storage/object-storage.module.js";
import { UsersModule } from "./users/users.module.js";
import { WorkspacesModule } from "./workspaces/workspaces.module.js";

@Module({
  imports: [
    AccountLifecycleModule,
    AiModule,
    AuthModule,
    DomainModule,
    HealthModule,
    MediaModule,
    ObjectStorageModule,
    UsersModule,
    WorkspacesModule,
  ],
})
export class AppModule {}
