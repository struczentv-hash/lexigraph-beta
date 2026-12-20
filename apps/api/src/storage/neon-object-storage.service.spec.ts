import { describe, expect, it } from "vitest";
import { ServiceUnavailableException } from "@nestjs/common";
import { NeonObjectStorageService } from "./neon-object-storage.service.js";
import type { NeonStorageConfig } from "./neon-storage.config.js";
const config:NeonStorageConfig={endpoint:"https://br-jolly-moon-bidbh34v.storage.c-5.ap-southeast-1.aws.neon.tech",region:"ap-southeast-1",accessKeyId:"test-access",secretAccessKey:"test-secret",bucketName:"lexigraph",presignExpiresSeconds:300};
const key="users/11111111-1111-4111-8111-111111111111/avatars/22222222-2222-4222-8222-222222222222";
const fixed=new Date("2026-12-17T10:20:30.000Z");
describe("NeonObjectStorageService",()=>{
 it("uses path-style bucket addressing and the configured signing region",()=>{
  const url=new URL(new NeonObjectStorageService(config).createUploadUrl(key,"image/png",1024,300,fixed).url);
  expect(url.pathname).toBe("/lexigraph/users/11111111-1111-4111-8111-111111111111/avatars/22222222-2222-4222-8222-222222222222");
  expect(url.hostname).toBe("br-jolly-moon-bidbh34v.storage.c-5.ap-southeast-1.aws.neon.tech");
  expect(url.searchParams.get("X-Amz-Credential")).toContain("/20261217/ap-southeast-1/s3/aws4_request");
  expect(url.searchParams.get("X-Amz-SignedHeaders")).toBe("content-length;content-type;host");
  expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[a-f0-9]{64}$/);
 });
 it("limits presigned operations to managed object keys",()=>{
  expect(()=>new NeonObjectStorageService(config).createDownloadUrl("users/other/private.txt")).toThrow(/managed media namespaces/);
  expect(()=>new NeonObjectStorageService(config).createListObjectsUrl("../")).toThrow(/managed media prefixes/);
 });
 it("limits upload size and expiry",()=>{
  expect(()=>new NeonObjectStorageService(config).createUploadUrl(key,"image/png",4*1024*1024+1)).toThrow(/4 MB/);
  expect(()=>new NeonObjectStorageService(config).createDownloadUrl(key,901)).toThrow(/expiry/);
 });
 it("fails closed when Neon is not configured",()=>{
  expect(()=>new NeonObjectStorageService(null).createDownloadUrl(key)).toThrow(ServiceUnavailableException);
 });
});
