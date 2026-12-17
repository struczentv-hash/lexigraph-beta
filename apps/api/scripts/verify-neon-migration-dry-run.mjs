import { readFile } from "node:fs/promises";
import { parseNeonStorageConfig } from "../dist/storage/neon-storage.config.js";
import { NeonObjectStorageService } from "../dist/storage/neon-object-storage.service.js";
import { assertManagedMediaObjectKey } from "../dist/storage/media-object-key.js";
const config=parseNeonStorageConfig(process.env);
if(!config)throw new Error("Neon storage configuration is required for a read-only destination inventory.");
const manifestPath=process.env.MEDIA_MIGRATION_MANIFEST_PATH;
if(!manifestPath)throw new Error("Set MEDIA_MIGRATION_MANIFEST_PATH to a JSON export of active/retained MediaAsset records.");
const parsed=JSON.parse(await readFile(manifestPath,"utf8"));
if(!Array.isArray(parsed))throw new Error("Migration manifest must be a JSON array.");
const expected=new Map();
for(const row of parsed){
 if(!row||typeof row.objectKey!=="string"||typeof row.byteSize!=="number"||!Number.isSafeInteger(row.byteSize)||row.byteSize<0)throw new Error("Every manifest row must include objectKey and non-negative integer byteSize.");
 assertManagedMediaObjectKey(row.objectKey);
 if(expected.has(row.objectKey))throw new Error("Migration manifest contains duplicate object keys.");
 expected.set(row.objectKey,{byteSize:row.byteSize,sha256:typeof row.sha256==="string"?row.sha256:null,assetId:row.assetId??null});
}
const storage=new NeonObjectStorageService(config);
const actual=new Map();
let totalPages=0;
const maxPages=20;
for(const prefix of ["users/","system/"]){
 let token;
 do{
  totalPages+=1;
  if(totalPages>maxPages)throw new Error("Dry-run inventory exceeded the 20-page safety limit; split the manifest/inventory into a separately reviewed scope.");
  const url=storage.createListObjectsUrl(prefix,token,250,120);
  const response=await fetch(url,{signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw new Error(`Read-only Neon inventory failed for ${prefix}: HTTP ${response.status}.`);
  const xml=await response.text();
  if(!xml.includes("<ListBucketResult"))throw new Error("Neon returned invalid ListObjectsV2 XML.");
  for(const block of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)){
   const key=block[1].match(/<Key>([\s\S]*?)<\/Key>/)?.[1]?.replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">");
   const size=Number(block[1].match(/<Size>(\d+)<\/Size>/)?.[1]);
   if(!key||!Number.isSafeInteger(size))throw new Error("Neon inventory entry is incomplete.");
   actual.set(key,{byteSize:size});
  }
  const truncated=/<IsTruncated>true<\/IsTruncated>/.test(xml);
  token=truncated?xml.match(/<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/)?.[1]:undefined;
  if(truncated&&!token)throw new Error("Neon omitted its continuation token.");
 }while(token);
}
const missing=[...expected].filter(([key])=>!actual.has(key)).map(([key])=>key);
const unexpected=[...actual].filter(([key])=>!expected.has(key)).map(([key])=>key);
const sizeMismatches=[...expected].filter(([key,value])=>actual.has(key)&&actual.get(key).byteSize!==value.byteSize).map(([key,value])=>({key,expected:value.byteSize,actual:actual.get(key).byteSize}));
const report={mode:"READ_ONLY_DRY_RUN",manifestObjects:expected.size,destinationObjects:actual.size,missingDestinationObjects:missing,unexpectedDestinationObjects:unexpected,sizeMismatches,hashesVerified:false,ready:missing.length===0&&unexpected.length===0&&sizeMismatches.length===0};
console.log(JSON.stringify(report,null,2));
if(!report.ready)process.exitCode=2;
