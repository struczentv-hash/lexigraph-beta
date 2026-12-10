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


-- Owner identifiers are immutable after creation. Ownership transfers are not
-- an approved product operation; blocking them prevents existing relationships
-- from silently becoming cross-user.
CREATE OR REPLACE FUNCTION "prevent_user_owner_change"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW."userId" IS DISTINCT FROM OLD."userId" THEN
    RAISE EXCEPTION 'Record ownership cannot be changed'
      USING ERRCODE = '23514', CONSTRAINT = TG_TABLE_NAME || '_owner_immutable_check';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "WordProfile_owner_immutable"
BEFORE UPDATE OF "userId" ON "WordProfile"
FOR EACH ROW EXECUTE FUNCTION "prevent_user_owner_change"();

CREATE TRIGGER "Cluster_owner_immutable"
BEFORE UPDATE OF "userId" ON "Cluster"
FOR EACH ROW EXECUTE FUNCTION "prevent_user_owner_change"();

CREATE TRIGGER "AIProposal_owner_immutable"
BEFORE UPDATE OF "userId" ON "AIProposal"
FOR EACH ROW EXECUTE FUNCTION "prevent_user_owner_change"();

CREATE TRIGGER "CalibrationExample_owner_immutable"
BEFORE UPDATE OF "userId" ON "CalibrationExample"
FOR EACH ROW EXECUTE FUNCTION "prevent_user_owner_change"();

CREATE TRIGGER "AIJob_owner_immutable"
BEFORE UPDATE OF "userId" ON "AIJob"
FOR EACH ROW EXECUTE FUNCTION "prevent_user_owner_change"();

CREATE TRIGGER "ChangeHistory_owner_immutable"
BEFORE UPDATE OF "userId" ON "ChangeHistory"
FOR EACH ROW EXECUTE FUNCTION "prevent_user_owner_change"();

-- A SenseNode may move between WordProfiles only when both profiles have
-- the same owner; its existing Bonds and ClusterMemberships then stay scoped.
CREATE OR REPLACE FUNCTION "enforce_sense_node_owner_on_move"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  old_owner UUID;
  new_owner UUID;
BEGIN
  IF NEW."wordProfileId" IS NOT DISTINCT FROM OLD."wordProfileId" THEN
    RETURN NEW;
  END IF;

  SELECT "userId" INTO old_owner
    FROM "WordProfile" WHERE "id" = OLD."wordProfileId";
  SELECT "userId" INTO new_owner
    FROM "WordProfile" WHERE "id" = NEW."wordProfileId";

  IF old_owner IS NOT NULL AND new_owner IS NOT NULL
    AND old_owner <> new_owner THEN
    RAISE EXCEPTION 'SenseNode cannot be moved to a WordProfile owned by another User'
      USING ERRCODE = '23514', CONSTRAINT = 'SenseNode_same_user_on_move_check';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER "SenseNode_owner_on_move_guard"
BEFORE UPDATE OF "wordProfileId" ON "SenseNode"
FOR EACH ROW EXECUTE FUNCTION "enforce_sense_node_owner_on_move"();

-- ChangeHistory may reference only a proposal owned by the same User.
CREATE OR REPLACE FUNCTION "enforce_change_history_proposal_ownership"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  proposal_owner UUID;
BEGIN
  IF NEW."aiProposalId" IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT "userId" INTO proposal_owner
    FROM "AIProposal" WHERE "id" = NEW."aiProposalId";

  IF proposal_owner IS NOT NULL AND proposal_owner <> NEW."userId" THEN
    RAISE EXCEPTION 'ChangeHistory and AIProposal must belong to the same User'
      USING ERRCODE = '23514', CONSTRAINT = 'ChangeHistory_proposal_same_user_check';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER "ChangeHistory_proposal_ownership_guard"
BEFORE INSERT OR UPDATE OF "userId", "aiProposalId" ON "ChangeHistory"
FOR EACH ROW EXECUTE FUNCTION "enforce_change_history_proposal_ownership"();
