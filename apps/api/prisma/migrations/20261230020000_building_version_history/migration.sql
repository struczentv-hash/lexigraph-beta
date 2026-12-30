CREATE TYPE "BuildingPublicationAction" AS ENUM ('PUBLISHED', 'ROLLED_BACK');

CREATE TABLE "BuildingPublicationEvent" (
  "id" UUID NOT NULL,
  "pageId" UUID NOT NULL,
  "action" "BuildingPublicationAction" NOT NULL,
  "activatedVersionNumber" INTEGER NOT NULL,
  "previousVersionNumber" INTEGER,
  "actorAdminId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BuildingPublicationEvent_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "BuildingPublicationEvent"
  ADD CONSTRAINT "BuildingPublicationEvent_pageId_fkey"
  FOREIGN KEY ("pageId") REFERENCES "BuildingPage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "BuildingPublicationEvent_pageId_createdAt_idx"
  ON "BuildingPublicationEvent"("pageId", "createdAt");
CREATE INDEX "BuildingPublicationEvent_actorAdminId_createdAt_idx"
  ON "BuildingPublicationEvent"("actorAdminId", "createdAt");
