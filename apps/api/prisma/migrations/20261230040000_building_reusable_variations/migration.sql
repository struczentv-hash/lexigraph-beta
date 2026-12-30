ALTER TABLE "BuildingReusableDefinition" DROP COLUMN "status";
DROP TYPE "BuildingReusableStatus";
ALTER TABLE "BuildingReusableDefinition" ADD COLUMN "parentDefinitionId" UUID;
ALTER TABLE "BuildingReusableDefinition"
  ADD CONSTRAINT "BuildingReusableDefinition_parentDefinitionId_fkey"
  FOREIGN KEY ("parentDefinitionId") REFERENCES "BuildingReusableDefinition"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
CREATE INDEX "BuildingReusableDefinition_parentDefinitionId_name_idx"
  ON "BuildingReusableDefinition"("parentDefinitionId", "name");
