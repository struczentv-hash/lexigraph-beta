import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { PrismaModule } from "../prisma/prisma.module.js";
import { ObjectStorageModule } from "../storage/object-storage.module.js";
import { MediaController, MediaReadController, PublicSystemMediaController } from "./media.controller.js";
import { MediaService } from "./media.service.js";

@Module({
  imports: [AuthModule, PrismaModule, ObjectStorageModule],
  controllers: [MediaController, PublicSystemMediaController, MediaReadController],
  providers: [MediaService],
  exports: [MediaService],
})
export class MediaModule {}
