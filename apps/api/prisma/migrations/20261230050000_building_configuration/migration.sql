CREATE TABLE "BuildingConfiguration" (
  "id" TEXT NOT NULL DEFAULT 'global',
  "propertyDefaults" JSONB NOT NULL DEFAULT '{}',
  "stateDefinitions" JSONB NOT NULL DEFAULT '[]',
  "revision" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BuildingConfiguration_pkey" PRIMARY KEY ("id")
);
