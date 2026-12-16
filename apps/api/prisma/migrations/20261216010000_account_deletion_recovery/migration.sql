CREATE TYPE "AccountRecoveryStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'EXPIRED');
CREATE TYPE "AccountDeletionJobStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');
ALTER TABLE "User" ADD COLUMN "deletionRequestedAt" TIMESTAMP(3), ADD COLUMN "deletionScheduledAt" TIMESTAMP(3), ADD COLUMN "deletionPausedUntil" TIMESTAMP(3), ADD COLUMN "deletionStartedAt" TIMESTAMP(3);
ALTER TABLE "User" ADD CONSTRAINT "User_deletion_schedule_check" CHECK (
 ("deletionRequestedAt" IS NULL AND "deletionScheduledAt" IS NULL AND "deletionPausedUntil" IS NULL AND "deletionStartedAt" IS NULL)
 OR ("role" = 'USER'::"UserRole" AND "deletionRequestedAt" IS NOT NULL AND "deletionScheduledAt" IS NOT NULL)
);
CREATE TABLE "AccountDeletionJob" (
 "id" UUID NOT NULL, "userId" UUID NOT NULL, "status" "AccountDeletionJobStatus" NOT NULL DEFAULT 'PENDING',
 "attemptCount" INTEGER NOT NULL DEFAULT 0, "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "lastError" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "AccountDeletionJob_pkey" PRIMARY KEY ("id"), CONSTRAINT "AccountDeletionJob_attempt_count_check" CHECK ("attemptCount" >= 0)
);
CREATE UNIQUE INDEX "AccountDeletionJob_userId_key" ON "AccountDeletionJob"("userId");
CREATE INDEX "AccountDeletionJob_status_availableAt_idx" ON "AccountDeletionJob"("status", "availableAt");
ALTER TABLE "AccountDeletionJob" ADD CONSTRAINT "AccountDeletionJob_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- Recovery decisions are intentionally retained after the USER row is purged.
CREATE TABLE "AccountRecoveryRequest" (
 "id" UUID NOT NULL, "userId" UUID NOT NULL, "createdByAdminId" UUID NOT NULL, "decidedByAdminId" UUID,
 "reason" TEXT NOT NULL, "status" "AccountRecoveryStatus" NOT NULL DEFAULT 'PENDING', "expiresAt" TIMESTAMP(3) NOT NULL,
 "decidedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "AccountRecoveryRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AccountRecoveryRequest_userId_status_expiresAt_idx" ON "AccountRecoveryRequest"("userId", "status", "expiresAt");
CREATE INDEX "AccountRecoveryRequest_createdByAdminId_createdAt_idx" ON "AccountRecoveryRequest"("createdByAdminId", "createdAt");
CREATE INDEX "AccountRecoveryRequest_decidedByAdminId_decidedAt_idx" ON "AccountRecoveryRequest"("decidedByAdminId", "decidedAt");
