CREATE TABLE "BuildingNavigationTrigger" (
  "id" UUID NOT NULL,
  "label" VARCHAR(60) NOT NULL,
  "pageId" UUID NOT NULL,
  "position" INTEGER NOT NULL DEFAULT 0,
  "createdByAdminId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BuildingNavigationTrigger_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "BuildingNavigationTrigger"
  ADD CONSTRAINT "BuildingNavigationTrigger_pageId_fkey"
  FOREIGN KEY ("pageId") REFERENCES "BuildingPage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "BuildingNavigationTrigger_position_createdAt_idx"
  ON "BuildingNavigationTrigger"("position", "createdAt");
CREATE INDEX "BuildingNavigationTrigger_pageId_idx"
  ON "BuildingNavigationTrigger"("pageId");
