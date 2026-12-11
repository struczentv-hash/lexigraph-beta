ALTER TABLE "AIProposal" ADD COLUMN "sourceJobId" UUID;
CREATE UNIQUE INDEX "AIProposal_sourceJobId_key" ON "AIProposal" ("sourceJobId");
ALTER TABLE "AIProposal" ADD CONSTRAINT "AIProposal_sourceJobId_fkey"
FOREIGN KEY ("sourceJobId") REFERENCES "AIJob"("id") ON DELETE SET NULL ON UPDATE CASCADE;
