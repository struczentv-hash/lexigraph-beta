import { ServiceUnavailableException } from "@nestjs/common";
import { createHash, createHmac } from "node:crypto";
import type { NeonStorageConfig } from "./neon-storage.config.js";
import type { MediaObjectStorage } from "./media-object-storage.js";
import type { PresignedUpload, SupportedImageContentType } from "./media-object-storage.js";
import { assertManagedMediaObjectKey } from "./media-object-key.js";

const ALGORITHM = "AWS4-HMAC-SHA256";
const SERVICE = "s3";
const TERMINATOR = "aws4_request";
const UNSIGNED_PAYLOAD = "UNSIGNED-PAYLOAD";
const MAX_EXPIRY = 900;
function sha256(value: string): string { return createHash("sha256").update(value, "utf8").digest("hex"); }
function hmac(key: Buffer | string, value: string): Buffer { return createHmac("sha256", key).update(value, "utf8").digest(); }
function encode(value: string): string { return encodeURIComponent(value).replace(/[!'()*]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`); }
function queryString(entries: Array<[string,string]>): string {
 return entries.map(([k,v])=>[encode(k),encode(v)] as const).sort(([ak,av],[bk,bv])=>ak===bk?(av===bv?0:av<bv?-1:1):ak<bk?-1:1).map(([k,v])=>`${k}=${v}`).join("&");
}
function dateParts(date: Date) { const iso=date.toISOString().replace(/[:-]|\.\d{3}/g,""); return {stamp:iso.slice(0,8),amz:iso}; }
function key(secret:string, stamp:string, region:string) { const d=hmac(`AWS4${secret}`,stamp); const r=hmac(d,region); const s=hmac(r,SERVICE); return hmac(s,TERMINATOR); }
function expiry(value:number) { if(!Number.isInteger(value)||value<1||value>MAX_EXPIRY) throw new Error("Presigned URL expiry is outside the allowed range."); }
export class NeonObjectStorageService implements MediaObjectStorage {
 constructor(private readonly config: NeonStorageConfig | null) {}
 isConfigured(): boolean { return this.config !== null; }
 createUploadUrl(objectKey:string, contentType:SupportedImageContentType, contentLength:number, expiresInSeconds=this.config?.presignExpiresSeconds??300, now=new Date()):PresignedUpload {
  if(!this.config) throw new ServiceUnavailableException("Media storage is not configured.");
  assertManagedMediaObjectKey(objectKey);
  if(!["image/jpeg","image/png","image/webp"].includes(contentType)) throw new Error("Unsupported media content type.");
  if(!Number.isInteger(contentLength)||contentLength<1||contentLength>4*1024*1024) throw new Error("Upload content length must be between 1 byte and 4 MB.");
  expiry(expiresInSeconds);
  return {url:this.presign("PUT",objectKey,expiresInSeconds,now,contentType,contentLength),method:"PUT",headers:{"Content-Type":contentType},expiresInSeconds};
 }
 createDownloadUrl(objectKey:string, expiresInSeconds=this.config?.presignExpiresSeconds??300, now=new Date(), responseCacheControl?:"private, max-age=60"|"private, no-store"|"public, max-age=300"):string {
  if(!this.config) throw new ServiceUnavailableException("Media storage is not configured.");
  assertManagedMediaObjectKey(objectKey); expiry(expiresInSeconds);
  return this.presign("GET",objectKey,expiresInSeconds,now,undefined,undefined,responseCacheControl);
 }
 createDeleteUrl(objectKey:string, expiresInSeconds=this.config?.presignExpiresSeconds??300, now=new Date()):string {
  if(!this.config) throw new ServiceUnavailableException("Media storage is not configured.");
  assertManagedMediaObjectKey(objectKey); expiry(expiresInSeconds);
  return this.presign("DELETE",objectKey,expiresInSeconds,now);
 }
 createListObjectsUrl(prefix:"users/"|"system/", continuationToken?:string, maxKeys=1000, expiresInSeconds=180, now=new Date()):string {
  if(!this.config) throw new ServiceUnavailableException("Media storage is not configured.");
  if(prefix!=="users/"&&prefix!=="system/") throw new Error("Object listing is restricted to managed media prefixes.");
  if(!Number.isInteger(maxKeys)||maxKeys<1||maxKeys>1000) throw new Error("Object listing page size must be between 1 and 1000.");
  if(continuationToken!==undefined&&(!continuationToken||continuationToken.length>2048)) throw new Error("Invalid continuation token.");
  expiry(expiresInSeconds);
  const q:Array<[string,string]>=[["list-type","2"],["max-keys",String(maxKeys)],["prefix",prefix]];
  if(continuationToken) q.push(["continuation-token",continuationToken]);
  return this.presign("GET","",expiresInSeconds,now,undefined,undefined,undefined,q);
 }
 private presign(method:"GET"|"PUT"|"DELETE", objectKey:string, expiresInSeconds:number, now:Date, contentType?:SupportedImageContentType, contentLength?:number, cacheControl?:string, extra:Array<[string,string]>=[]):string {
  const c=this.config; if(!c) throw new ServiceUnavailableException("Media storage is not configured.");
  const {stamp,amz}=dateParts(now);
  const scope=`${stamp}/${c.region}/${SERVICE}/${TERMINATOR}`;
  const endpoint=new URL(c.endpoint);
  const host=endpoint.host;
  const encodedKey=objectKey.split("/").map(encode).join("/");
  const uri=`/${encode(c.bucketName)}${objectKey?"/"+encodedKey:""}`;
  const signedHeaders=contentType?(contentLength===undefined?"content-type;host":"content-length;content-type;host"):"host";
  const q:Array<[string,string]>=[...extra,["X-Amz-Algorithm",ALGORITHM],["X-Amz-Credential",`${c.accessKeyId}/${scope}`],["X-Amz-Date",amz],["X-Amz-Expires",String(expiresInSeconds)],["X-Amz-SignedHeaders",signedHeaders]];
  if(cacheControl) q.push(["response-cache-control",cacheControl]);
  const headers=contentType?(contentLength===undefined?`content-type:${contentType}\nhost:${host}\n`:`content-length:${contentLength}\ncontent-type:${contentType}\nhost:${host}\n`):`host:${host}\n`;
  const canonical=`${method}\n${uri}\n${queryString(q)}\n${headers}\n${signedHeaders}\n${UNSIGNED_PAYLOAD}`;
  const toSign=[ALGORITHM,amz,scope,sha256(canonical)].join("\n");
  const signature=hmac(key(c.secretAccessKey,stamp,c.region),toSign).toString("hex");
  return `${c.endpoint}${uri}?${queryString([...q,["X-Amz-Signature",signature]])}`;
 }
}
