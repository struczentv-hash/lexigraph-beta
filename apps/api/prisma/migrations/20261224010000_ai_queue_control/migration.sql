ALTER TYPE "AIJobStatus" ADD VALUE IF NOT EXISTS 'CANCELLED';

CREATE TABLE "AIQueueControl" (
  "id" INTEGER NOT NULL DEFAULT 1,
  "pausedUntil" TIMESTAMP(3),
  "pauseReason" TEXT,
  "quotaPauseCount" INTEGER NOT NULL DEFAULT 0,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AIQueueControl_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AIQueueControl_singleton_check" CHECK ("id" = 1)
);

INSERT INTO "AIQueueControl" ("id", "updatedAt") VALUES (1, CURRENT_TIMESTAMP);
