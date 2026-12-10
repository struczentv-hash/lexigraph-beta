-- Enforce ownership invariants for relationships whose endpoints inherit userId.
-- These checks live in PostgreSQL so direct SQL and future application paths share the same boundary.

CREATE OR REPLACE FUNCTION "enforce_wordform_bond_ownership"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  owner_a UUID;
  owner_b UUID;
  lexical_type_a "LexicalType";
  lexical_type_b "LexicalType";
BEGIN
  SELECT "userId", "lexicalType"
    INTO owner_a, lexical_type_a
    FROM "WordProfile"
    WHERE "id" = NEW."wordProfileAId";

  SELECT "userId", "lexicalType"
    INTO owner_b, lexical_type_b
    FROM "WordProfile"
    WHERE "id" = NEW."wordProfileBId";

  IF owner_a IS NULL OR owner_b IS NULL THEN
    RETURN NEW; -- The foreign keys report missing endpoints.
  END IF;

  IF owner_a <> owner_b THEN
    RAISE EXCEPTION 'WordformBond endpoints must belong to the same User'
      USING ERRCODE = '23514', CONSTRAINT = 'WordformBond_same_user_check';
  END IF;

  IF lexical_type_a <> 'WORD'::"LexicalType"
    OR lexical_type_b <> 'WORD'::"LexicalType" THEN
    RAISE EXCEPTION 'WordformBond endpoints must both be WORD profiles'
      USING ERRCODE = '23514', CONSTRAINT = 'WordformBond_word_profiles_only_check';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER "WordformBond_ownership_guard"
BEFORE INSERT OR UPDATE OF "wordProfileAId", "wordProfileBId"
ON "WordformBond"
FOR EACH ROW
EXECUTE FUNCTION "enforce_wordform_bond_ownership"();

CREATE OR REPLACE FUNCTION "enforce_meaning_bond_ownership"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  owner_a UUID;
  owner_b UUID;
BEGIN
  SELECT wp."userId"
    INTO owner_a
    FROM "SenseNode" sn
    JOIN "WordProfile" wp ON wp."id" = sn."wordProfileId"
    WHERE sn."id" = NEW."senseNodeAId";

  SELECT wp."userId"
    INTO owner_b
    FROM "SenseNode" sn
    JOIN "WordProfile" wp ON wp."id" = sn."wordProfileId"
    WHERE sn."id" = NEW."senseNodeBId";

  IF owner_a IS NULL OR owner_b IS NULL THEN
    RETURN NEW; -- The foreign keys report missing endpoints.
  END IF;

  IF owner_a <> owner_b THEN
    RAISE EXCEPTION 'MeaningBond endpoints must belong to the same User'
      USING ERRCODE = '23514', CONSTRAINT = 'MeaningBond_same_user_check';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER "MeaningBond_ownership_guard"
BEFORE INSERT OR UPDATE OF "senseNodeAId", "senseNodeBId"
ON "MeaningBond"
FOR EACH ROW
EXECUTE FUNCTION "enforce_meaning_bond_ownership"();

CREATE OR REPLACE FUNCTION "enforce_cluster_membership_ownership"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  cluster_owner UUID;
  sense_owner UUID;
BEGIN
  SELECT "userId"
    INTO cluster_owner
    FROM "Cluster"
    WHERE "id" = NEW."clusterId";

  SELECT wp."userId"
    INTO sense_owner
    FROM "SenseNode" sn
    JOIN "WordProfile" wp ON wp."id" = sn."wordProfileId"
    WHERE sn."id" = NEW."senseNodeId";

  IF cluster_owner IS NULL OR sense_owner IS NULL THEN
    RETURN NEW; -- The foreign keys report missing endpoints.
  END IF;

  IF cluster_owner <> sense_owner THEN
    RAISE EXCEPTION 'ClusterMembership endpoints must belong to the same User'
      USING ERRCODE = '23514', CONSTRAINT = 'ClusterMembership_same_user_check';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER "ClusterMembership_ownership_guard"
BEFORE INSERT OR UPDATE OF "clusterId", "senseNodeId"
ON "ClusterMembership"
FOR EACH ROW
EXECUTE FUNCTION "enforce_cluster_membership_ownership"();

-- Serialize hierarchy mutations per User, then reject any parent chain that
-- reaches the row being inserted/updated. This protects multi-level cycles.
CREATE OR REPLACE FUNCTION "prevent_cluster_hierarchy_cycles"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  creates_cycle BOOLEAN;
BEGIN
  IF NEW."parentClusterId" IS NULL THEN
    RETURN NEW;
  END IF;

  PERFORM pg_advisory_xact_lock(
    hashtextextended(NEW."userId"::text, 12648430)
  );

  WITH RECURSIVE ancestors("id", "parentClusterId") AS (
    SELECT c."id", c."parentClusterId"
      FROM "Cluster" c
      WHERE c."id" = NEW."parentClusterId"
        AND c."userId" = NEW."userId"
    UNION
    SELECT parent."id", parent."parentClusterId"
      FROM "Cluster" parent
      JOIN ancestors child ON parent."id" = child."parentClusterId"
      WHERE parent."userId" = NEW."userId"
  )
  SELECT EXISTS (
    SELECT 1 FROM ancestors WHERE "id" = NEW."id"
  ) INTO creates_cycle;

  IF creates_cycle THEN
    RAISE EXCEPTION 'Cluster hierarchy must not contain cycles'
      USING ERRCODE = '23514', CONSTRAINT = 'Cluster_hierarchy_acyclic_check';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER "Cluster_hierarchy_cycle_guard"
BEFORE INSERT OR UPDATE OF "parentClusterId", "userId"
ON "Cluster"
FOR EACH ROW
EXECUTE FUNCTION "prevent_cluster_hierarchy_cycles"();
