import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { PrismaModule } from "../prisma/prisma.module.js";
import { ObjectStorageModule } from "../storage/object-storage.module.js";
import { AccountLifecycleController } from "./account-lifecycle.controller.js";
import { AccountLifecycleService } from "./account-lifecycle.service.js";
@Module({ imports: [AuthModule, PrismaModule, ObjectStorageModule], controllers: [AccountLifecycleController], providers: [AccountLifecycleService] })
export class AccountLifecycleModule {}
