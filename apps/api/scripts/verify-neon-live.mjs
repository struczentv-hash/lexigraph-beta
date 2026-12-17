import { randomUUID } from "node:crypto";
import { parseNeonStorageConfig } from "../dist/storage/neon-storage.config.js";
import { NeonObjectStorageService } from "../dist/storage/neon-object-storage.service.js";
import { createUserMediaObjectKey } from "../dist/storage/media-object-key.js";
function assert(condition,message){if(!condition)throw new Error(message);}
const config=parseNeonStorageConfig(process.env);
if(!config)throw new Error("Neon Object Storage credentials are not configured.");
if(process.env.NEON_STORAGE_TEST_BUCKET_ISOLATED!=="true")throw new Error("Refusing live tests unless NEON_STORAGE_TEST_BUCKET_ISOLATED=true.");
if(!/(?:^|-)(?:test|testing|sandbox|staging|nonprod|dev)(?:-|$)/i.test(config.bucketName))throw new Error("Refusing live tests unless bucket name explicitly identifies a non-production test bucket.");
if(process.env.NEON_STORAGE_TEST_BUCKET_CONFIRM?.trim()!==config.bucketName)throw new Error("NEON_STORAGE_TEST_BUCKET_CONFIRM must exactly match the isolated test bucket.");
const origin=process.env.NEON_STORAGE_TEST_CORS_ORIGIN?.trim();
if(!origin||!origin.startsWith("https://"))throw new Error("NEON_STORAGE_TEST_CORS_ORIGIN must be the HTTPS frontend origin configured in the isolated bucket CORS policy.");
const storage=new NeonObjectStorageService(config);
const key=createUserMediaObjectKey(randomUUID(),"avatars",randomUUID());
const bytes=Buffer.from("lexigraph-neon-storage-smoke-test:"+randomUUID());
let uploaded=false;
try{
 const wrong=storage.createUploadUrl(key,"image/png",bytes.length,120);
 const mismatch=await fetch(wrong.url,{method:"PUT",headers:{"Content-Type":"image/jpeg","Content-Length":String(bytes.length)},body:bytes,signal:AbortSignal.timeout(15000)});
 assert(mismatch.status===403,`Signed content-type mismatch should be rejected; got HTTP ${mismatch.status}.`);
 const corsUrl=storage.createUploadUrl(key,"image/png",bytes.length,120).url;
 const cors=await fetch(corsUrl,{method:"OPTIONS",headers:{Origin:origin,"Access-Control-Request-Method":"PUT","Access-Control-Request-Headers":"content-type"},signal:AbortSignal.timeout(15000)});
 assert(cors.ok,`PUT CORS preflight failed: HTTP ${cors.status}.`);
 assert(cors.headers.get("access-control-allow-origin")===origin,"Bucket CORS did not allow the exact configured frontend origin.");
 assert((cors.headers.get("access-control-allow-methods")||"").toUpperCase().split(/[ ,]+/).includes("PUT"),"Bucket CORS did not allow PUT.");
 assert((cors.headers.get("access-control-allow-headers")||"").toLowerCase().split(/[ ,]+/).includes("content-type"),"Bucket CORS did not allow Content-Type.");
 const put=storage.createUploadUrl(key,"image/png",bytes.length,120);
 const putResponse=await fetch(put.url,{method:"PUT",headers:{"Content-Type":"image/png","Content-Length":String(bytes.length)},body:bytes,signal:AbortSignal.timeout(15000)});
 assert(putResponse.ok,`Signed PUT failed: HTTP ${putResponse.status}.`); uploaded=true;
 const get=await fetch(storage.createDownloadUrl(key,120),{signal:AbortSignal.timeout(15000)});
 assert(get.ok,`Signed GET failed: HTTP ${get.status}.`);
 assert(Buffer.from(await get.arrayBuffer()).equals(bytes),"GET bytes differ from uploaded bytes.");
 const list=await fetch(storage.createListObjectsUrl("users/",undefined,1000,120),{signal:AbortSignal.timeout(15000)});
 assert(list.ok,`ListObjectsV2 failed: HTTP ${list.status}.`);
 assert((await list.text()).includes(key),"ListObjectsV2 did not return the smoke-test object.");
 const expired=await fetch(storage.createDownloadUrl(key,60,new Date(Date.now()-120000)),{signal:AbortSignal.timeout(15000)});
 assert(expired.status===403,`Expired URL was not rejected: HTTP ${expired.status}.`);
 const del=await fetch(storage.createDeleteUrl(key,120),{method:"DELETE",signal:AbortSignal.timeout(15000)});
 assert(del.ok||del.status===404,`DELETE failed: HTTP ${del.status}.`); uploaded=false;
 console.log("Neon isolated-bucket smoke test passed: exact-origin PUT CORS, signed PUT, content-type binding, GET integrity, ListObjectsV2, expiry, DELETE.");
}finally{
 if(uploaded){try{await fetch(storage.createDeleteUrl(key,120),{method:"DELETE",signal:AbortSignal.timeout(15000)});}catch{console.error("WARNING: cleanup failed; remove the unique test object from the isolated Neon bucket.");}}
}
