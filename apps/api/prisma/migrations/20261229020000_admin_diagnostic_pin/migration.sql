CREATE TABLE "AdminDiagnosticConfig" (
  "id" INTEGER NOT NULL DEFAULT 1,
  "adminUserId" UUID NOT NULL,
  "pinHash" TEXT NOT NULL,
  "failedAttempts" INTEGER NOT NULL DEFAULT 0,
  "failedAttemptTimes" TIMESTAMP(3)[] NOT NULL DEFAULT ARRAY[]::TIMESTAMP(3)[],
  "windowStartedAt" TIMESTAMP(3),
  "lockedUntil" TIMESTAMP(3),
  "lockoutCycles" INTEGER NOT NULL DEFAULT 0,
  "iconMediaAssetId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AdminDiagnosticConfig_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AdminDiagnosticConfig_adminUserId_key"
  ON "AdminDiagnosticConfig"("adminUserId");
CREATE UNIQUE INDEX "AdminDiagnosticConfig_iconMediaAssetId_key"
  ON "AdminDiagnosticConfig"("iconMediaAssetId");

ALTER TABLE "AdminDiagnosticConfig"
  ADD CONSTRAINT "AdminDiagnosticConfig_adminUserId_fkey"
  FOREIGN KEY ("adminUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AdminDiagnosticConfig"
  ADD CONSTRAINT "AdminDiagnosticConfig_iconMediaAssetId_fkey"
  FOREIGN KEY ("iconMediaAssetId") REFERENCES "MediaAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "AdminDiagnosticAudit" (
  "id" UUID NOT NULL,
  "adminUserId" UUID NOT NULL,
  "eventType" TEXT NOT NULL,
  "outcome" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AdminDiagnosticAudit_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AdminDiagnosticAudit_adminUserId_createdAt_idx"
  ON "AdminDiagnosticAudit"("adminUserId", "createdAt");

ALTER TABLE "AdminDiagnosticAudit"
  ADD CONSTRAINT "AdminDiagnosticAudit_adminUserId_fkey"
  FOREIGN KEY ("adminUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
