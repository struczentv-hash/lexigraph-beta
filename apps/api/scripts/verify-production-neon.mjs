import { randomUUID } from "node:crypto";
import { parseNeonStorageConfig } from "../dist/storage/neon-storage.config.js";
import { createSystemMediaObjectKey } from "../dist/storage/media-object-key.js";
import { NeonObjectStorageService } from "../dist/storage/neon-object-storage.service.js";
const config=parseNeonStorageConfig(process.env);
if(!config)throw new Error("Production Neon Object Storage configuration is incomplete.");
if(config.region!=="ap-southeast-1")throw new Error("Unexpected Neon production storage region.");
const origin=process.env.NEON_STORAGE_CORS_ORIGIN?.trim();
if(!origin||!/^https:\/\//.test(origin))throw new Error("NEON_STORAGE_CORS_ORIGIN must be an HTTPS frontend origin.");
const apiBase=process.env.API_PUBLIC_BASE_URL?.trim();
if(!apiBase)throw new Error("API_PUBLIC_BASE_URL is required for production media read grants.");
const apiUrl=new URL(apiBase);
if(apiUrl.protocol!=="https:"||apiUrl.username||apiUrl.password||apiUrl.search||apiUrl.hash||!["","/"].includes(apiUrl.pathname))throw new Error("API_PUBLIC_BASE_URL must be an HTTPS origin.");
const storage=new NeonObjectStorageService(config);
const corsKey=createSystemMediaObjectKey("avatars",randomUUID());
const corsUrl=storage.createUploadUrl(corsKey,"image/png",1,120).url;
const cors=await fetch(corsUrl,{method:"OPTIONS",headers:{Origin:origin,"Access-Control-Request-Method":"PUT","Access-Control-Request-Headers":"content-type"},signal:AbortSignal.timeout(15000)});
if(!cors.ok||cors.headers.get("access-control-allow-origin")!==origin)throw new Error("Neon production bucket CORS did not allow the exact configured frontend origin.");
if(!(cors.headers.get("access-control-allow-methods")||"").toUpperCase().split(/[ ,]+/).includes("PUT"))throw new Error("Neon production bucket CORS did not allow PUT.");
if(!(cors.headers.get("access-control-allow-headers")||"").toLowerCase().split(/[ ,]+/).includes("content-type"))throw new Error("Neon production bucket CORS did not allow Content-Type.");
for(const prefix of ["users/","system/"]){
 const response=await fetch(storage.createListObjectsUrl(prefix,undefined,1,120),{signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw new Error(`Neon production ListObjectsV2 preflight failed for managed prefix ${prefix}: HTTP ${response.status}.`);
 await response.body?.cancel();
}
console.log("Neon production preflight passed: credentials, exact-origin PUT CORS, configured region, and managed-prefix ListObjectsV2 access. No objects were written or deleted.");
