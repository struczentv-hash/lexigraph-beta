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
