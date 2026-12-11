-- Add fenced processing leases and an index for due/stale queue claims.
ALTER TABLE "AIJob" ADD COLUMN "leaseToken" UUID;
CREATE INDEX "AIJob_status_startedAt_availableAt_idx"
  ON "AIJob" ("status", "startedAt", "availableAt");

-- Normalize any pre-existing rows before enforcing lifecycle/lease consistency.
UPDATE "AIJob"
SET "status" = 'PENDING',
    "startedAt" = NULL,
    "completedAt" = NULL,
    "leaseToken" = NULL
WHERE "status" = 'PROCESSING';

UPDATE "AIJob"
SET "startedAt" = NULL,
    "leaseToken" = NULL
WHERE "status" IN ('PENDING', 'COMPLETED', 'FAILED');

UPDATE "AIJob"
SET "completedAt" = CASE WHEN "status" = 'PENDING' THEN NULL ELSE COALESCE("completedAt", "updatedAt") END
WHERE "status" IN ('COMPLETED', 'FAILED');

ALTER TABLE "AIJob"
  ADD CONSTRAINT "AIJob_lease_state_consistency_check"
  CHECK (
    ("status" = 'PENDING' AND "startedAt" IS NULL AND "completedAt" IS NULL AND "leaseToken" IS NULL)
    OR
    ("status" = 'PROCESSING' AND "startedAt" IS NOT NULL AND "completedAt" IS NULL AND "leaseToken" IS NOT NULL)
    OR
    ("status" IN ('COMPLETED', 'FAILED') AND "startedAt" IS NULL AND "completedAt" IS NOT NULL AND "leaseToken" IS NULL)
  );
