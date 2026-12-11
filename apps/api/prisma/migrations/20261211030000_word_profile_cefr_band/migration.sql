CREATE TYPE "CEFRBand" AS ENUM ('A1', 'A2', 'B1', 'B2', 'C1', 'C2');

ALTER TABLE "WordProfile"
ADD COLUMN "cefrBand" "CEFRBand";
