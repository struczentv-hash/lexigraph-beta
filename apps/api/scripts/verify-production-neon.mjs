import { parseNeonStorageConfig } from "../dist/storage/neon-storage.config.js";
import { NeonObjectStorageService } from "../dist/storage/neon-object-storage.service.js";
const config=parseNeonStorageConfig(process.env);
if(!config)throw new Error("Production Neon Object Storage configuration is incomplete.");
if(config.region!=="ap-southeast-1")throw new Error("Unexpected Neon production storage region.");
const origin=process.env.NEON_STORAGE_CORS_ORIGIN?.trim();
if(!origin||!/^https:\/\//.test(origin))throw new Error("NEON_STORAGE_CORS_ORIGIN must be an HTTPS frontend origin.");
const storage=new NeonObjectStorageService(config);
for(const prefix of ["users/","system/"]){
 const response=await fetch(storage.createListObjectsUrl(prefix,undefined,1,120),{signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw new Error(`Neon production ListObjectsV2 preflight failed for managed prefix ${prefix}: HTTP ${response.status}.`);
 await response.body?.cancel();
}
console.log("Neon production preflight passed: credentials, configured region, and managed-prefix ListObjectsV2 access. No objects were written or deleted.");
