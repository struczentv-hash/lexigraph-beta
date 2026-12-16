-- Repair legacy rows before enforcing account-lifecycle invariants.
-- Keep the pending request with the latest expiry; close older duplicates as expired.
WITH ranked_pending AS (
  SELECT "id",
         ROW_NUMBER() OVER (
           PARTITION BY "userId"
           ORDER BY "expiresAt" DESC, "createdAt" DESC, "id" DESC
         ) AS pending_rank
  FROM "AccountRecoveryRequest"
  WHERE "status" = 'PENDING'
)
UPDATE "AccountRecoveryRequest" AS request
SET "status" = 'EXPIRED',
    "decidedAt" = COALESCE(request."decidedAt", request."updatedAt", request."createdAt", CURRENT_TIMESTAMP),
    "updatedAt" = CURRENT_TIMESTAMP
FROM ranked_pending
WHERE request."id" = ranked_pending."id"
  AND ranked_pending.pending_rank > 1;

-- Every decided request must carry a decision timestamp; pending requests must not.
UPDATE "AccountRecoveryRequest"
SET "decidedAt" = COALESCE("decidedAt", "updatedAt", "createdAt", CURRENT_TIMESTAMP),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "status" <> 'PENDING'
  AND "decidedAt" IS NULL;

UPDATE "AccountRecoveryRequest"
SET "decidedAt" = NULL,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "status" = 'PENDING'
  AND "decidedAt" IS NOT NULL;

-- Restore the approved seven-day retention window for malformed schedules.
UPDATE "User"
SET "deletionScheduledAt" = "deletionRequestedAt" + INTERVAL '7 days',
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "deletionRequestedAt" IS NOT NULL
  AND "deletionScheduledAt" IS NOT NULL
  AND "deletionScheduledAt" < "deletionRequestedAt";

-- Legacy attemptCount values included claims and media-wait cycles; reset them
-- because the counter now represents actual failed purge attempts only.
UPDATE "AccountDeletionJob"
SET "attemptCount" = 0
WHERE "attemptCount" > 0;

CREATE UNIQUE INDEX "AccountRecoveryRequest_one_pending_per_user"
  ON "AccountRecoveryRequest"("userId")
  WHERE "status" = 'PENDING';

ALTER TABLE "User"
  ADD CONSTRAINT "User_deletion_order_check"
  CHECK ("deletionScheduledAt" IS NULL OR "deletionScheduledAt" >= "deletionRequestedAt");

ALTER TABLE "AccountRecoveryRequest"
  ADD CONSTRAINT "AccountRecoveryRequest_decision_check"
  CHECK (("status" = 'PENDING') = ("decidedAt" IS NULL));
