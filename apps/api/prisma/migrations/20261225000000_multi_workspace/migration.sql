-- Lexigraph 2.0-C: create account-owned Workspaces and preserve the legacy
-- single-database experience by backfilling one ALL-mode Default Workspace.
CREATE TYPE "WorkspaceInclusionMode" AS ENUM ('ALL', 'CUSTOM');

ALTER TABLE "User" ADD COLUMN "defaultWorkspaceId" UUID;

CREATE TABLE "Workspace" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Workspace_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WorkspaceWordProfile" (
  "id" UUID NOT NULL,
  "workspaceId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "wordProfileId" UUID NOT NULL,
  "inclusionMode" "WorkspaceInclusionMode" NOT NULL DEFAULT 'ALL',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WorkspaceWordProfile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WorkspaceSenseNode" (
  "id" UUID NOT NULL,
  "workspaceId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "wordProfileId" UUID NOT NULL,
  "senseNodeId" UUID NOT NULL,
  CONSTRAINT "WorkspaceSenseNode_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Workspace_id_userId_key" ON "Workspace"("id", "userId");
CREATE INDEX "Workspace_userId_createdAt_idx" ON "Workspace"("userId", "createdAt");
CREATE UNIQUE INDEX "WorkspaceWordProfile_workspaceId_wordProfileId_key" ON "WorkspaceWordProfile"("workspaceId", "wordProfileId");
CREATE UNIQUE INDEX "WorkspaceWordProfile_workspaceId_userId_wordProfileId_key" ON "WorkspaceWordProfile"("workspaceId", "userId", "wordProfileId");
CREATE INDEX "WorkspaceWordProfile_userId_wordProfileId_idx" ON "WorkspaceWordProfile"("userId", "wordProfileId");
CREATE UNIQUE INDEX "WorkspaceSenseNode_workspaceId_senseNodeId_key" ON "WorkspaceSenseNode"("workspaceId", "senseNodeId");
CREATE INDEX "WorkspaceSenseNode_workspaceId_wordProfileId_idx" ON "WorkspaceSenseNode"("workspaceId", "wordProfileId");
CREATE INDEX "WorkspaceSenseNode_senseNodeId_idx" ON "WorkspaceSenseNode"("senseNodeId");

ALTER TABLE "Workspace"
  ADD CONSTRAINT "Workspace_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Stable, resumable-in-transaction backfill: exactly one default per existing user.
INSERT INTO "Workspace" ("id", "userId", "name", "updatedAt")
SELECT gen_random_uuid(), u."id", 'My Workspace', CURRENT_TIMESTAMP
FROM "User" u
WHERE u."defaultWorkspaceId" IS NULL;

INSERT INTO "WorkspaceWordProfile"
  ("id", "workspaceId", "userId", "wordProfileId", "inclusionMode", "updatedAt")
SELECT gen_random_uuid(), w."id", w."userId", wp."id", 'ALL'::"WorkspaceInclusionMode", CURRENT_TIMESTAMP
FROM "Workspace" w
JOIN "WordProfile" wp ON wp."userId" = w."userId";

UPDATE "User" u
SET "defaultWorkspaceId" = w."id"
FROM "Workspace" w
WHERE w."userId" = u."id"
  AND u."defaultWorkspaceId" IS NULL;

ALTER TABLE "WorkspaceWordProfile"
  ADD CONSTRAINT "WorkspaceWordProfile_workspaceId_userId_fkey"
  FOREIGN KEY ("workspaceId", "userId")
  REFERENCES "Workspace"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "WorkspaceWordProfile_wordProfileId_userId_fkey"
  FOREIGN KEY ("wordProfileId", "userId")
  REFERENCES "WordProfile"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WorkspaceSenseNode"
  ADD CONSTRAINT "WorkspaceSenseNode_workspaceId_userId_wordProfileId_fkey"
  FOREIGN KEY ("workspaceId", "userId", "wordProfileId")
  REFERENCES "WorkspaceWordProfile"("workspaceId", "userId", "wordProfileId")
  ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "WorkspaceSenseNode_senseNodeId_wordProfileId_fkey"
  FOREIGN KEY ("senseNodeId", "wordProfileId")
  REFERENCES "SenseNode"("id", "wordProfileId")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- The cyclic pointer is deferred so account creation can insert User first and
-- Workspace second in one transaction. User deletion removes both rows before
-- the deferred check is evaluated at commit.
ALTER TABLE "User"
  ALTER COLUMN "defaultWorkspaceId" SET NOT NULL,
  ADD CONSTRAINT "User_defaultWorkspaceId_id_fkey"
  FOREIGN KEY ("defaultWorkspaceId", "id")
  REFERENCES "Workspace"("id", "userId")
  ON DELETE NO ACTION ON UPDATE NO ACTION
  DEFERRABLE INITIALLY DEFERRED;

-- A Workspace can never contain explicit SenseNode rows for an ALL membership.
CREATE OR REPLACE FUNCTION "enforce_workspace_sense_mode"()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE mode "WorkspaceInclusionMode";
BEGIN
  SELECT "inclusionMode" INTO mode
  FROM "WorkspaceWordProfile"
  WHERE "workspaceId" = NEW."workspaceId"
    AND "userId" = NEW."userId"
    AND "wordProfileId" = NEW."wordProfileId";
  IF mode IS DISTINCT FROM 'CUSTOM'::"WorkspaceInclusionMode" THEN
    RAISE EXCEPTION 'Explicit SenseNode selections require CUSTOM inclusion mode'
      USING ERRCODE = '23514', CONSTRAINT = 'WorkspaceSenseNode_custom_only_check';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "WorkspaceSenseNode_custom_only_guard"
BEFORE INSERT OR UPDATE ON "WorkspaceSenseNode"
FOR EACH ROW EXECUTE FUNCTION "enforce_workspace_sense_mode"();


-- Serialize every SenseNode creation/move with ALL -> CUSTOM conversion by
-- locking the parent WordProfile. This covers API, imports, and background jobs.
CREATE OR REPLACE FUNCTION "lock_workspace_parent_for_sense_mutation"()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM "WordProfile"
  WHERE "id" = NEW."wordProfileId"
  FOR UPDATE;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "SenseNode_workspace_parent_lock"
BEFORE INSERT OR UPDATE OF "wordProfileId" ON "SenseNode"
FOR EACH ROW EXECUTE FUNCTION "lock_workspace_parent_for_sense_mutation"();


-- Prevent changing the account's designated Default Workspace after creation.
CREATE OR REPLACE FUNCTION "prevent_default_workspace_reassignment"()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."defaultWorkspaceId" IS DISTINCT FROM OLD."defaultWorkspaceId" THEN
    RAISE EXCEPTION 'Default Workspace cannot be reassigned'
      USING ERRCODE = '23514', CONSTRAINT = 'User_default_workspace_immutable_check';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "User_default_workspace_immutable"
BEFORE UPDATE OF "defaultWorkspaceId" ON "User"
FOR EACH ROW EXECUTE FUNCTION "prevent_default_workspace_reassignment"();

CREATE TRIGGER "Workspace_owner_immutable"
BEFORE UPDATE OF "userId" ON "Workspace"
FOR EACH ROW EXECUTE FUNCTION "prevent_user_owner_change"();

-- A CUSTOM -> ALL transition must remove explicit rows first. This closes the
-- direct-SQL path that could otherwise leave stale selections under ALL mode.
CREATE OR REPLACE FUNCTION "guard_workspace_inclusion_mode_change"()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."inclusionMode" = 'ALL'::"WorkspaceInclusionMode"
     AND OLD."inclusionMode" = 'CUSTOM'::"WorkspaceInclusionMode"
     AND EXISTS (
       SELECT 1 FROM "WorkspaceSenseNode" s
       WHERE s."workspaceId" = OLD."workspaceId"
         AND s."userId" = OLD."userId"
         AND s."wordProfileId" = OLD."wordProfileId"
     ) THEN
    RAISE EXCEPTION 'Explicit SenseNode selections must be removed before switching to ALL'
      USING ERRCODE = '23514', CONSTRAINT = 'WorkspaceWordProfile_all_without_selections_check';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "WorkspaceWordProfile_mode_guard"
BEFORE UPDATE OF "inclusionMode" ON "WorkspaceWordProfile"
FOR EACH ROW EXECUTE FUNCTION "guard_workspace_inclusion_mode_change"();


-- Every newly created canonical WordProfile joins its owner's Default Workspace
-- in ALL mode. This preserves the pre-2.0 single-list experience across every
-- creation path, including future import and AI activation services.
CREATE OR REPLACE FUNCTION "include_new_word_profile_in_default_workspace"()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE default_workspace UUID;
BEGIN
  SELECT "defaultWorkspaceId" INTO default_workspace
  FROM "User" WHERE "id" = NEW."userId";
  IF default_workspace IS NULL THEN
    RAISE EXCEPTION 'User must have a Default Workspace before creating vocabulary'
      USING ERRCODE = '23514', CONSTRAINT = 'WordProfile_default_workspace_required_check';
  END IF;
  INSERT INTO "WorkspaceWordProfile"
    ("id", "workspaceId", "userId", "wordProfileId", "inclusionMode", "createdAt", "updatedAt")
  VALUES
    (gen_random_uuid(), default_workspace, NEW."userId", NEW."id", 'ALL'::"WorkspaceInclusionMode", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  ON CONFLICT ("workspaceId", "wordProfileId") DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "WordProfile_default_workspace_membership"
AFTER INSERT ON "WordProfile"
FOR EACH ROW EXECUTE FUNCTION "include_new_word_profile_in_default_workspace"();
