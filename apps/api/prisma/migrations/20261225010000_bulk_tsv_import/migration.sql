-- Lexigraph 2.0-E: durable preview and row-level provenance for strict TSV imports.
CREATE TYPE "ImportBatchStatus" AS ENUM ('PREVIEWED', 'COMMITTED');
CREATE TYPE "ImportRowStatus" AS ENUM ('READY', 'INVALID', 'CREATED', 'REUSED');

CREATE TABLE "ImportBatch" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "workspaceId" UUID NOT NULL,
  "sourceFilename" TEXT,
  "fingerprint" TEXT NOT NULL,
  "idempotencyKey" TEXT NOT NULL,
  "status" "ImportBatchStatus" NOT NULL DEFAULT 'PREVIEWED',
  "totalRows" INTEGER NOT NULL DEFAULT 0,
  "readyRows" INTEGER NOT NULL DEFAULT 0,
  "invalidRows" INTEGER NOT NULL DEFAULT 0,
  "createdProfiles" INTEGER NOT NULL DEFAULT 0,
  "reusedProfiles" INTEGER NOT NULL DEFAULT 0,
  "createdSenses" INTEGER NOT NULL DEFAULT 0,
  "reusedSenses" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "committedAt" TIMESTAMP(3),
  CONSTRAINT "ImportBatch_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ImportBatchRow" (
  "id" UUID NOT NULL,
  "batchId" UUID NOT NULL,
  "rowNumber" INTEGER NOT NULL,
  "normalizedInput" JSONB NOT NULL,
  "status" "ImportRowStatus" NOT NULL DEFAULT 'READY',
  "error" TEXT,
  "outcome" JSONB,
  "wordProfileId" UUID,
  "senseNodeId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ImportBatchRow_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ImportBatch_userId_idempotencyKey_key" ON "ImportBatch"("userId", "idempotencyKey");
CREATE INDEX "ImportBatch_userId_createdAt_idx" ON "ImportBatch"("userId", "createdAt");
CREATE INDEX "ImportBatch_workspaceId_createdAt_idx" ON "ImportBatch"("workspaceId", "createdAt");
CREATE UNIQUE INDEX "ImportBatchRow_batchId_rowNumber_key" ON "ImportBatchRow"("batchId", "rowNumber");
CREATE INDEX "ImportBatchRow_batchId_status_idx" ON "ImportBatchRow"("batchId", "status");
CREATE INDEX "ImportBatchRow_wordProfileId_idx" ON "ImportBatchRow"("wordProfileId");
CREATE INDEX "ImportBatchRow_senseNodeId_idx" ON "ImportBatchRow"("senseNodeId");

ALTER TABLE "ImportBatch"
  ADD CONSTRAINT "ImportBatch_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "ImportBatch_workspaceId_userId_fkey"
  FOREIGN KEY ("workspaceId", "userId") REFERENCES "Workspace"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ImportBatchRow"
  ADD CONSTRAINT "ImportBatchRow_batchId_fkey"
  FOREIGN KEY ("batchId") REFERENCES "ImportBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "ImportBatchRow_wordProfileId_fkey"
  FOREIGN KEY ("wordProfileId") REFERENCES "WordProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "ImportBatchRow_senseNodeId_fkey"
  FOREIGN KEY ("senseNodeId") REFERENCES "SenseNode"("id") ON DELETE SET NULL ON UPDATE CASCADE;
