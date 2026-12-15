import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { PrismaModule } from "../prisma/prisma.module.js";
import { R2StorageModule } from "../storage/r2-storage.module.js";
import { MediaController, PublicSystemMediaController } from "./media.controller.js";
import { MediaService } from "./media.service.js";

@Module({
  imports: [AuthModule, PrismaModule, R2StorageModule],
  controllers: [MediaController, PublicSystemMediaController],
  providers: [MediaService],
  exports: [MediaService],
})
export class MediaModule {}
