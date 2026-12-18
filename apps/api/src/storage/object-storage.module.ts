import { Module } from "@nestjs/common";
import { MEDIA_OBJECT_STORAGE } from "./media-object-storage.js";
import { parseNeonStorageConfig } from "./neon-storage.config.js";
import { NeonObjectStorageService } from "./neon-object-storage.service.js";
@Module({
 providers:[{provide:MEDIA_OBJECT_STORAGE,useFactory:()=>new NeonObjectStorageService(parseNeonStorageConfig(process.env))}],
 exports:[MEDIA_OBJECT_STORAGE],
})
export class ObjectStorageModule {}
