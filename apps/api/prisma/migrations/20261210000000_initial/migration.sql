-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'USER');

-- CreateEnum
CREATE TYPE "LexicalType" AS ENUM ('WORD', 'PHRASE', 'IDIOM');

-- CreateEnum
CREATE TYPE "PartOfSpeech" AS ENUM ('NOUN', 'VERB', 'ADJECTIVE', 'ADVERB', 'PRONOUN', 'DETERMINER', 'PREPOSITION', 'CONJUNCTION', 'INTERJECTION');

-- CreateEnum
CREATE TYPE "MeaningBondType" AS ENUM ('SIMILARITY', 'ANTONYM');

-- CreateEnum
CREATE TYPE "AntonymMode" AS ENUM ('GRADABLE', 'COMPLEMENTARY', 'CONVERSE');

-- CreateEnum
CREATE TYPE "ProposalStatus" AS ENUM ('PENDING', 'VALIDATED', 'ACTIVATED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AIJobStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "ChangeEntityType" AS ENUM ('WORD_PROFILE', 'SENSE_NODE', 'SENSE_EXAMPLE', 'MEANING_BOND', 'WORDFORM_BOND', 'CLUSTER', 'CLUSTER_MEMBERSHIP');

-- CreateEnum
CREATE TYPE "ChangeAction" AS ENUM ('CREATED', 'UPDATED', 'DELETED', 'MERGED', 'SPLIT', 'MOVED', 'ACTIVATED');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WordProfile" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "headword" TEXT NOT NULL,
    "lexicalType" "LexicalType" NOT NULL,
    "pronunciation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WordProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SenseNode" (
    "id" UUID NOT NULL,
    "wordProfileId" UUID NOT NULL,
    "partOfSpeech" "PartOfSpeech" NOT NULL,
    "definition" TEXT,
    "vietnameseMeaning" TEXT NOT NULL,
    "context" TEXT,
    "register" TEXT,
    "connotation" TEXT,
    "intensity" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SenseNode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SenseExample" (
    "id" UUID NOT NULL,
    "senseNodeId" UUID NOT NULL,
    "sentence" TEXT NOT NULL,
    "translation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SenseExample_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WordformBond" (
    "id" UUID NOT NULL,
    "wordProfileAId" UUID NOT NULL,
    "wordProfileBId" UUID NOT NULL,
    "level" INTEGER NOT NULL,
    "evidence" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WordformBond_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MeaningBond" (
    "id" UUID NOT NULL,
    "senseNodeAId" UUID NOT NULL,
    "senseNodeBId" UUID NOT NULL,
    "type" "MeaningBondType" NOT NULL,
    "strength" INTEGER NOT NULL,
    "antonymMode" "AntonymMode",
    "directionalAttributes" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MeaningBond_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cluster" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "parentClusterId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cluster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClusterMembership" (
    "id" UUID NOT NULL,
    "clusterId" UUID NOT NULL,
    "senseNodeId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClusterMembership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIProposal" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "ProposalStatus" NOT NULL DEFAULT 'PENDING',
    "validationErrors" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AIProposal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CalibrationExample" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "leftItem" TEXT NOT NULL,
    "rightItem" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "round" INTEGER,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CalibrationExample_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIJob" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "jobType" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "AIJobStatus" NOT NULL DEFAULT 'PENDING',
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AIJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChangeHistory" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "entityType" "ChangeEntityType" NOT NULL,
    "entityId" UUID NOT NULL,
    "action" "ChangeAction" NOT NULL,
    "beforeData" JSONB,
    "afterData" JSONB,
    "reason" TEXT,
    "aiProposalId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChangeHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "WordProfile_userId_headword_lexicalType_key" ON "WordProfile"("userId", "headword", "lexicalType");

-- CreateIndex
CREATE UNIQUE INDEX "WordProfile_id_userId_key" ON "WordProfile"("id", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "SenseNode_id_wordProfileId_key" ON "SenseNode"("id", "wordProfileId");

-- CreateIndex
CREATE UNIQUE INDEX "Cluster_id_userId_key" ON "Cluster"("id", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "ClusterMembership_clusterId_senseNodeId_key" ON "ClusterMembership"("clusterId", "senseNodeId");

-- CreateIndex
CREATE INDEX "CalibrationExample_userId_round_idx" ON "CalibrationExample"("userId", "round");

-- CreateIndex
CREATE INDEX "AIJob_status_availableAt_idx" ON "AIJob"("status", "availableAt");

-- CreateIndex
CREATE INDEX "AIJob_userId_createdAt_idx" ON "AIJob"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "AIJob_userId_idempotencyKey_key" ON "AIJob"("userId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "ChangeHistory_userId_createdAt_idx" ON "ChangeHistory"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "ChangeHistory_entityType_entityId_idx" ON "ChangeHistory"("entityType", "entityId");

-- AddForeignKey
ALTER TABLE "WordProfile" ADD CONSTRAINT "WordProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SenseNode" ADD CONSTRAINT "SenseNode_wordProfileId_fkey" FOREIGN KEY ("wordProfileId") REFERENCES "WordProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SenseExample" ADD CONSTRAINT "SenseExample_senseNodeId_fkey" FOREIGN KEY ("senseNodeId") REFERENCES "SenseNode"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WordformBond" ADD CONSTRAINT "WordformBond_wordProfileAId_fkey" FOREIGN KEY ("wordProfileAId") REFERENCES "WordProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WordformBond" ADD CONSTRAINT "WordformBond_wordProfileBId_fkey" FOREIGN KEY ("wordProfileBId") REFERENCES "WordProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeaningBond" ADD CONSTRAINT "MeaningBond_senseNodeAId_fkey" FOREIGN KEY ("senseNodeAId") REFERENCES "SenseNode"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeaningBond" ADD CONSTRAINT "MeaningBond_senseNodeBId_fkey" FOREIGN KEY ("senseNodeBId") REFERENCES "SenseNode"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cluster" ADD CONSTRAINT "Cluster_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cluster" ADD CONSTRAINT "Cluster_parentClusterId_userId_fkey" FOREIGN KEY ("parentClusterId", "userId") REFERENCES "Cluster"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClusterMembership" ADD CONSTRAINT "ClusterMembership_clusterId_fkey" FOREIGN KEY ("clusterId") REFERENCES "Cluster"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClusterMembership" ADD CONSTRAINT "ClusterMembership_senseNodeId_fkey" FOREIGN KEY ("senseNodeId") REFERENCES "SenseNode"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIProposal" ADD CONSTRAINT "AIProposal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalibrationExample" ADD CONSTRAINT "CalibrationExample_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIJob" ADD CONSTRAINT "AIJob_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChangeHistory" ADD CONSTRAINT "ChangeHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChangeHistory" ADD CONSTRAINT "ChangeHistory_aiProposalId_fkey" FOREIGN KEY ("aiProposalId") REFERENCES "AIProposal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Constraints that Prisma Schema cannot express directly.
-- Keep these statements in the initial migration after the generated DDL.

ALTER TABLE "WordformBond"
  ADD CONSTRAINT "WordformBond_no_self_link_check"
  CHECK ("wordProfileAId" <> "wordProfileBId"),
  ADD CONSTRAINT "WordformBond_level_range_check"
  CHECK ("level" BETWEEN 1 AND 4),
  ADD CONSTRAINT "WordformBond_evidence_nonempty_check"
  CHECK (length(btrim("evidence")) > 0);

CREATE UNIQUE INDEX "WordformBond_unordered_pair_key"
  ON "WordformBond" (
    LEAST("wordProfileAId", "wordProfileBId"),
    GREATEST("wordProfileAId", "wordProfileBId")
  );

CREATE INDEX "WordformBond_wordProfileAId_idx"
  ON "WordformBond" ("wordProfileAId");

CREATE INDEX "WordformBond_wordProfileBId_idx"
  ON "WordformBond" ("wordProfileBId");

ALTER TABLE "MeaningBond"
  ADD CONSTRAINT "MeaningBond_no_self_link_check"
  CHECK ("senseNodeAId" <> "senseNodeBId"),
  ADD CONSTRAINT "MeaningBond_type_strength_mode_check"
  CHECK (
    (
      "type" = 'SIMILARITY'::"MeaningBondType"
      AND "strength" BETWEEN 0 AND 100
      AND "antonymMode" IS NULL
    )
    OR
    (
      "type" = 'ANTONYM'::"MeaningBondType"
      AND "strength" = 0
      AND "antonymMode" IS NOT NULL
    )
  );

CREATE UNIQUE INDEX "MeaningBond_unordered_pair_key"
  ON "MeaningBond" (
    LEAST("senseNodeAId", "senseNodeBId"),
    GREATEST("senseNodeAId", "senseNodeBId")
  );

CREATE INDEX "MeaningBond_senseNodeAId_idx"
  ON "MeaningBond" ("senseNodeAId");

CREATE INDEX "MeaningBond_senseNodeBId_idx"
  ON "MeaningBond" ("senseNodeBId");

CREATE OR REPLACE FUNCTION "is_valid_directional_attributes"(value jsonb)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  item jsonb;
  seen_dimensions text[] := ARRAY[]::text[];
BEGIN
  IF value IS NULL THEN
    RETURN TRUE;
  END IF;

  IF jsonb_typeof(value) <> 'array' THEN
    RETURN FALSE;
  END IF;

  FOR item IN SELECT jsonb_array_elements(value)
  LOOP
    IF jsonb_typeof(item) <> 'object'
      OR (item - 'dimension' - 'relation') <> '{}'::jsonb
      OR NOT (item ? 'dimension')
      OR NOT (item ? 'relation')
      OR jsonb_typeof(item->'dimension') <> 'string'
      OR jsonb_typeof(item->'relation') <> 'string'
      OR item->>'dimension' NOT IN (
        'INTENSITY',
        'SPECIFICITY',
        'FORMALITY',
        'CONNOTATION',
        'CONTEXTUAL_SCOPE'
      )
      OR item->>'relation' NOT IN (
        'A_LESS_THAN_B',
        'A_GREATER_THAN_B',
        'A_EQUAL_TO_B'
      )
    THEN
      RETURN FALSE;
    END IF;

    IF item->>'dimension' = ANY(seen_dimensions) THEN
      RETURN FALSE;
    END IF;

    seen_dimensions := array_append(seen_dimensions, item->>'dimension');
  END LOOP;

  RETURN TRUE;
END;
$$;

ALTER TABLE "MeaningBond"
  ADD CONSTRAINT "MeaningBond_directional_attributes_shape_check"
  CHECK ("directionalAttributes" IS NULL OR "is_valid_directional_attributes"("directionalAttributes"));

ALTER TABLE "Cluster"
  ADD CONSTRAINT "Cluster_no_self_parent_check"
  CHECK ("parentClusterId" IS NULL OR "parentClusterId" <> "id");

CREATE INDEX "Cluster_parentClusterId_idx"
  ON "Cluster" ("parentClusterId");

CREATE INDEX "ClusterMembership_senseNodeId_idx"
  ON "ClusterMembership" ("senseNodeId");

ALTER TABLE "CalibrationExample"
  ADD CONSTRAINT "CalibrationExample_score_range_check"
  CHECK ("score" BETWEEN 0 AND 100);

ALTER TABLE "AIJob"
  ADD CONSTRAINT "AIJob_attemptCount_nonnegative_check"
  CHECK ("attemptCount" >= 0);
