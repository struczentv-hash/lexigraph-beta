import { Module } from "@nestjs/common";
import { parseR2StorageConfig } from "./r2-storage.config.js";
import { R2PresignedUrlService } from "./r2-presigned-url.service.js";

export const R2_STORAGE_CONFIG = Symbol("R2_STORAGE_CONFIG");

@Module({
  providers: [
    {
      provide: R2_STORAGE_CONFIG,
      useFactory: () => parseR2StorageConfig(process.env),
    },
    {
      provide: R2PresignedUrlService,
      useFactory: (config: ReturnType<typeof parseR2StorageConfig>) =>
        new R2PresignedUrlService(config),
      inject: [R2_STORAGE_CONFIG],
    },
  ],
  exports: [R2PresignedUrlService],
})
export class R2StorageModule {}
