ALTER TABLE "BuildingPage"
  ADD COLUMN "applicationPageKey" VARCHAR(40);

CREATE UNIQUE INDEX "BuildingPage_applicationPageKey_key"
  ON "BuildingPage"("applicationPageKey");