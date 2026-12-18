import { describe, expect, it } from "vitest";
import { parseNeonStorageConfig } from "./neon-storage.config.js";
const complete = {
 NEON_STORAGE_ENDPOINT:"https://br-jolly-moon-bidbh34v.storage.c-5.ap-southeast-1.aws.neon.tech",
 NEON_STORAGE_REGION:"ap-southeast-1",
 NEON_STORAGE_ACCESS_KEY_ID:"test-access",
 NEON_STORAGE_SECRET_ACCESS_KEY:"test-secret",
 NEON_STORAGE_BUCKET:"lexigraph",
};
describe("parseNeonStorageConfig",()=>{
 it("keeps storage disabled when no Neon settings are present",()=>expect(parseNeonStorageConfig({})).toBeNull());
 it("accepts the Neon S3 endpoint, actual region, and path-style bucket configuration",()=>{
  expect(parseNeonStorageConfig(complete)).toEqual({endpoint:new URL(complete.NEON_STORAGE_ENDPOINT).origin,region:complete.NEON_STORAGE_REGION,accessKeyId:complete.NEON_STORAGE_ACCESS_KEY_ID,secretAccessKey:complete.NEON_STORAGE_SECRET_ACCESS_KEY,bucketName:complete.NEON_STORAGE_BUCKET,presignExpiresSeconds:300});
 });
 it("rejects partial configuration",()=>expect(()=>parseNeonStorageConfig({NEON_STORAGE_BUCKET:"lexigraph"})).toThrow(/Incomplete Neon/));
 it("rejects non-HTTPS, pathful, or credential-bearing endpoints",()=>{
  for(const endpoint of ["http://storage.example","https://storage.example/bucket","https://user:pass@storage.example"])
   expect(()=>parseNeonStorageConfig({...complete,NEON_STORAGE_ENDPOINT:endpoint})).toThrow(/ENDPOINT/);
 });
 it("rejects unsafe expiry and malformed bucket names",()=>{
  expect(()=>parseNeonStorageConfig({...complete,NEON_STORAGE_PRESIGN_EXPIRES_SECONDS:"3600"})).toThrow(/PRESIGN_EXPIRES/);
  expect(()=>parseNeonStorageConfig({...complete,NEON_STORAGE_BUCKET:"Bad_Bucket"})).toThrow(/BUCKET/);
 });
});
