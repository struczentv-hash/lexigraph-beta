import pg from "pg";
import { writeFile } from "node:fs/promises";
const connectionString=process.env.DATABASE_URL?.trim();
if(!connectionString)throw new Error("DATABASE_URL is required to export a read-only retained-media manifest.");
const outputPath=process.env.MEDIA_MIGRATION_MANIFEST_PATH?.trim();
if(!outputPath)throw new Error("MEDIA_MIGRATION_MANIFEST_PATH must name the manifest output file.");
const pool=new pg.Pool({connectionString,max:1,connectionTimeoutMillis:10000,statement_timeout:15000});
try{
 const invalid=await pool.query(`
  SELECT COUNT(*)::int AS "count"
  FROM "MediaAsset"
  WHERE "status" = 'ACTIVE'
    AND ("objectKey" IS NULL OR "byteSize" IS NULL OR "byteSize" < 1)
 `);
 if(Number(invalid.rows[0]?.count??0)>0)throw new Error("Active MediaAsset rows contain missing/invalid object keys or byte sizes; reconcile them before N7 inventory.");
 const result=await pool.query(`
  SELECT "id" AS "assetId", "objectKey", "byteSize", "sha256"
  FROM "MediaAsset"
  WHERE "status" = 'ACTIVE'
    AND "objectKey" IS NOT NULL
    AND "byteSize" IS NOT NULL
  ORDER BY "objectKey" ASC
 `);
 const manifest=result.rows.map(row=>({
  assetId:row.assetId,
  objectKey:row.objectKey,
  byteSize:Number(row.byteSize),
  ...(typeof row.sha256==="string"?{sha256:row.sha256}:{})
 }));
 await writeFile(outputPath,JSON.stringify(manifest,null,2),{encoding:"utf8",mode:0o600});
 console.log(`Exported ${manifest.length} ACTIVE media records to the local read-only migration manifest. No database rows or storage objects were changed.`);
}finally{
 await pool.end();
}
