CREATE TYPE "BuildingPageExposure" AS ENUM ('NAVIGATION', 'PAGE_LINK', 'UNLISTED');

CREATE TABLE "BuildingPage" (
  "id" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "isSystem" BOOLEAN NOT NULL DEFAULT FALSE,
  "exposure" "BuildingPageExposure" NOT NULL DEFAULT 'UNLISTED',
  "activeVersionNumber" INTEGER,
  "createdByAdminId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BuildingPage_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "BuildingPage_slug_key" ON "BuildingPage"("slug");
CREATE INDEX "BuildingPage_isSystem_exposure_idx" ON "BuildingPage"("isSystem", "exposure");

CREATE TABLE "BuildingPageDraft" (
  "id" UUID NOT NULL,
  "pageId" UUID NOT NULL,
  "content" JSONB NOT NULL,
  "revision" INTEGER NOT NULL DEFAULT 1,
  "updatedByAdminId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BuildingPageDraft_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "BuildingPageDraft_pageId_key" ON "BuildingPageDraft"("pageId");
ALTER TABLE "BuildingPageDraft" ADD CONSTRAINT "BuildingPageDraft_pageId_fkey"
  FOREIGN KEY ("pageId") REFERENCES "BuildingPage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "BuildingPublishedVersion" (
  "id" UUID NOT NULL,
  "pageId" UUID NOT NULL,
  "versionNumber" INTEGER NOT NULL,
  "content" JSONB NOT NULL,
  "contentHash" VARCHAR(64) NOT NULL,
  "publishedByAdminId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BuildingPublishedVersion_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "BuildingPublishedVersion_pageId_versionNumber_key" ON "BuildingPublishedVersion"("pageId", "versionNumber");
CREATE INDEX "BuildingPublishedVersion_pageId_createdAt_idx" ON "BuildingPublishedVersion"("pageId", "createdAt");
ALTER TABLE "BuildingPublishedVersion" ADD CONSTRAINT "BuildingPublishedVersion_pageId_fkey"
  FOREIGN KEY ("pageId") REFERENCES "BuildingPage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
