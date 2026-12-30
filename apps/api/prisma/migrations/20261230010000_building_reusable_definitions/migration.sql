CREATE TYPE "BuildingReusableStatus" AS ENUM ('ACTIVE', 'ARCHIVED');
CREATE TABLE "BuildingReusableDefinition" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "content" JSONB NOT NULL,
  "status" "BuildingReusableStatus" NOT NULL DEFAULT 'ACTIVE',
  "createdByAdminId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BuildingReusableDefinition_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "BuildingReusableDefinition_status_name_idx" ON "BuildingReusableDefinition"("status", "name");
