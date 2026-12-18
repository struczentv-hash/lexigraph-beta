ALTER TABLE "MediaUsageMeter"
ADD COLUMN "monthlyTransferBytes" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "MediaReadGrant" (
    "id" UUID NOT NULL,
    "assetId" UUID NOT NULL,
    "tokenHash" VARCHAR(64) NOT NULL,
    "monthStart" DATE NOT NULL,
    "reservedBytes" INTEGER NOT NULL,
    "actualBytes" INTEGER,
    "fetchedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MediaReadGrant_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MediaReadGrant_tokenHash_key" ON "MediaReadGrant"("tokenHash");
CREATE INDEX "MediaReadGrant_assetId_idx" ON "MediaReadGrant"("assetId");
CREATE INDEX "MediaReadGrant_expiresAt_idx" ON "MediaReadGrant"("expiresAt");
CREATE INDEX "MediaReadGrant_consumedAt_idx" ON "MediaReadGrant"("consumedAt");
CREATE INDEX "MediaReadGrant_monthStart_idx" ON "MediaReadGrant"("monthStart");

ALTER TABLE "MediaReadGrant"
ADD CONSTRAINT "MediaReadGrant_assetId_fkey"
FOREIGN KEY ("assetId") REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;
