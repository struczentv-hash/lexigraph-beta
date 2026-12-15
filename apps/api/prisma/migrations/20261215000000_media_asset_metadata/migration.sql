-- Media metadata foundation. Object bytes remain in private R2; this migration stores metadata only.
CREATE TYPE "MediaCategory" AS ENUM ('AVATAR', 'BACKGROUND');
CREATE TYPE "MediaSource" AS ENUM ('USER_UPLOAD', 'SYSTEM');
CREATE TYPE "MediaAssetStatus" AS ENUM ('PENDING_UPLOAD', 'QUARANTINED', 'ACTIVE', 'REJECTED', 'DELETION_QUEUED', 'DELETED');
CREATE TYPE "MediaVisibility" AS ENUM ('PRIVATE', 'AUTHENTICATED', 'PUBLIC');
CREATE TYPE "BackgroundScope" AS ENUM ('APPLICATION', 'WORKSPACE', 'PANEL');
CREATE TYPE "MediaUploadReservationStatus" AS ENUM ('RESERVED', 'UPLOADED', 'VERIFIED', 'FAILED', 'EXPIRED', 'RELEASED');
CREATE TYPE "MediaDeletionJobStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED');

ALTER TABLE "User" ADD COLUMN "avatarMediaAssetId" UUID;

CREATE TABLE "MediaAsset" (
  "id" UUID NOT NULL,
  "ownerUserId" UUID,
  "category" "MediaCategory" NOT NULL,
  "source" "MediaSource" NOT NULL,
  "status" "MediaAssetStatus" NOT NULL DEFAULT 'PENDING_UPLOAD',
  "visibility" "MediaVisibility" NOT NULL DEFAULT 'PRIVATE',
  "objectKey" TEXT NOT NULL,
  "contentType" TEXT,
  "byteSize" INTEGER,
  "width" INTEGER,
  "height" INTEGER,
  "sha256" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "verifiedAt" TIMESTAMP(3),
  "publishedAt" TIMESTAMP(3),
  "deletionEligibleAt" TIMESTAMP(3),
  "deletedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "MediaAsset_source_owner_check" CHECK (
    ("source" = 'USER_UPLOAD'::"MediaSource" AND "ownerUserId" IS NOT NULL)
    OR ("source" = 'SYSTEM'::"MediaSource" AND "ownerUserId" IS NULL)
  ),
  CONSTRAINT "MediaAsset_public_visibility_check" CHECK (
    "visibility" <> 'PUBLIC'::"MediaVisibility"
    OR ("source" = 'SYSTEM'::"MediaSource" AND "publishedAt" IS NOT NULL)
  ),
  CONSTRAINT "MediaAsset_size_check" CHECK ("byteSize" IS NULL OR "byteSize" BETWEEN 1 AND 4194304),
  CONSTRAINT "MediaAsset_content_type_check" CHECK (
    "contentType" IS NULL OR "contentType" IN ('image/jpeg', 'image/png', 'image/webp')
  ),
  CONSTRAINT "MediaAsset_dimensions_check" CHECK (
    ("width" IS NULL AND "height" IS NULL)
    OR ("width" > 0 AND "height" > 0)
  ),
  CONSTRAINT "MediaAsset_sha256_check" CHECK ("sha256" IS NULL OR "sha256" ~ '^[0-9a-f]{64}$'),
  CONSTRAINT "MediaAsset_version_check" CHECK ("version" >= 1),
  CONSTRAINT "MediaAsset_active_metadata_check" CHECK (
    "status" NOT IN ('ACTIVE'::"MediaAssetStatus", 'DELETION_QUEUED'::"MediaAssetStatus")
    OR (
      "contentType" IS NOT NULL AND "byteSize" IS NOT NULL
      AND "width" IS NOT NULL AND "height" IS NOT NULL
      AND "sha256" IS NOT NULL AND "verifiedAt" IS NOT NULL
    )
  ),
  CONSTRAINT "MediaAsset_object_key_check" CHECK (
    (
      "source" = 'USER_UPLOAD'::"MediaSource"
      AND "ownerUserId" IS NOT NULL
      AND "objectKey" LIKE ('users/' || "ownerUserId"::text || '/%')
      AND (
        ("category" = 'AVATAR'::"MediaCategory" AND "objectKey" ~ ('^users/' || "ownerUserId"::text || '/avatars/[0-9a-fA-F-]{36}$'))
        OR ("category" = 'BACKGROUND'::"MediaCategory" AND "objectKey" ~ ('^users/' || "ownerUserId"::text || '/backgrounds/[0-9a-fA-F-]{36}$'))
      )
    )
    OR (
      "source" = 'SYSTEM'::"MediaSource"
      AND "ownerUserId" IS NULL
      AND (
        ("category" = 'AVATAR'::"MediaCategory" AND "objectKey" ~ '^system/avatars/[0-9a-fA-F-]{36}$')
        OR ("category" = 'BACKGROUND'::"MediaCategory" AND "objectKey" ~ '^system/backgrounds/[0-9a-fA-F-]{36}$')
      )
    )
  )
);

CREATE TABLE "BackgroundPreference" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "scope" "BackgroundScope" NOT NULL,
  "scopeKey" TEXT NOT NULL DEFAULT '',
  "mediaAssetId" UUID NOT NULL,
  "settings" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BackgroundPreference_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "BackgroundPreference_scope_key_check" CHECK (
    ("scope" = 'APPLICATION'::"BackgroundScope" AND "scopeKey" = '')
    OR ("scope" = 'WORKSPACE'::"BackgroundScope" AND "scopeKey" IN ('VOCABULARY', 'GRAPH', 'IMPORT'))
    OR ("scope" = 'PANEL'::"BackgroundScope" AND length("scopeKey") BETWEEN 1 AND 128)
  )
);

CREATE TABLE "MediaUploadReservation" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "assetId" UUID NOT NULL,
  "replacesAssetId" UUID,
  "status" "MediaUploadReservationStatus" NOT NULL DEFAULT 'RESERVED',
  "reservedBytes" INTEGER NOT NULL,
  "quotaCreditBytes" INTEGER NOT NULL DEFAULT 0,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MediaUploadReservation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "MediaUploadReservation_bytes_check" CHECK (
    "reservedBytes" BETWEEN 1 AND 4194304
    AND "quotaCreditBytes" BETWEEN 0 AND 4194304
  ),
  CONSTRAINT "MediaUploadReservation_replacement_check" CHECK (
    "replacesAssetId" IS NULL OR "replacesAssetId" <> "assetId"
  )
);

CREATE TABLE "MediaDeletionJob" (
  "id" UUID NOT NULL,
  "assetId" UUID NOT NULL,
  "status" "MediaDeletionJobStatus" NOT NULL DEFAULT 'PENDING',
  "attemptCount" INTEGER NOT NULL DEFAULT 0,
  "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastError" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MediaDeletionJob_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "MediaDeletionJob_attempt_count_check" CHECK ("attemptCount" >= 0)
);

CREATE UNIQUE INDEX "MediaAsset_objectKey_key" ON "MediaAsset"("objectKey");
CREATE INDEX "MediaAsset_ownerUserId_category_status_idx" ON "MediaAsset"("ownerUserId", "category", "status");
CREATE INDEX "MediaAsset_source_category_visibility_status_idx" ON "MediaAsset"("source", "category", "visibility", "status");
CREATE INDEX "MediaAsset_status_deletionEligibleAt_idx" ON "MediaAsset"("status", "deletionEligibleAt");
CREATE UNIQUE INDEX "BackgroundPreference_userId_scope_scopeKey_key" ON "BackgroundPreference"("userId", "scope", "scopeKey");
CREATE INDEX "BackgroundPreference_mediaAssetId_idx" ON "BackgroundPreference"("mediaAssetId");
CREATE UNIQUE INDEX "MediaUploadReservation_assetId_key" ON "MediaUploadReservation"("assetId");
CREATE INDEX "MediaUploadReservation_replacesAssetId_idx" ON "MediaUploadReservation"("replacesAssetId");
CREATE INDEX "MediaUploadReservation_userId_status_expiresAt_idx" ON "MediaUploadReservation"("userId", "status", "expiresAt");
CREATE INDEX "MediaUploadReservation_status_expiresAt_idx" ON "MediaUploadReservation"("status", "expiresAt");
CREATE UNIQUE INDEX "MediaDeletionJob_assetId_key" ON "MediaDeletionJob"("assetId");
CREATE INDEX "MediaDeletionJob_status_availableAt_idx" ON "MediaDeletionJob"("status", "availableAt");

ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_ownerUserId_fkey"
  FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "BackgroundPreference" ADD CONSTRAINT "BackgroundPreference_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BackgroundPreference" ADD CONSTRAINT "BackgroundPreference_mediaAssetId_fkey"
  FOREIGN KEY ("mediaAssetId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MediaUploadReservation" ADD CONSTRAINT "MediaUploadReservation_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MediaUploadReservation" ADD CONSTRAINT "MediaUploadReservation_assetId_fkey"
  FOREIGN KEY ("assetId") REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MediaUploadReservation" ADD CONSTRAINT "MediaUploadReservation_replacesAssetId_fkey"
  FOREIGN KEY ("replacesAssetId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MediaDeletionJob" ADD CONSTRAINT "MediaDeletionJob_assetId_fkey"
  FOREIGN KEY ("assetId") REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "User" ADD CONSTRAINT "User_avatarMediaAssetId_fkey"
  FOREIGN KEY ("avatarMediaAssetId") REFERENCES "MediaAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Selected avatars may reference only an active owned upload or a published system asset.
CREATE OR REPLACE FUNCTION "enforce_user_selected_avatar"()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  asset_row "MediaAsset"%ROWTYPE;
BEGIN
  IF NEW."avatarMediaAssetId" IS NULL THEN RETURN NEW; END IF;
  SELECT * INTO asset_row FROM "MediaAsset" WHERE "id" = NEW."avatarMediaAssetId";
  IF NOT FOUND THEN RETURN NEW; END IF;
  IF asset_row."category" <> 'AVATAR'::"MediaCategory"
    OR asset_row."status" <> 'ACTIVE'::"MediaAssetStatus"
    OR NOT (
      (asset_row."source" = 'USER_UPLOAD'::"MediaSource" AND asset_row."ownerUserId" = NEW."id")
      OR (asset_row."source" = 'SYSTEM'::"MediaSource" AND asset_row."visibility" = 'PUBLIC'::"MediaVisibility" AND asset_row."publishedAt" IS NOT NULL)
    ) THEN
    RAISE EXCEPTION 'User avatar must reference an active owned avatar or published system avatar'
      USING ERRCODE = '23514', CONSTRAINT = 'User_avatar_media_policy_check';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "User_selected_avatar_guard"
BEFORE INSERT OR UPDATE OF "avatarMediaAssetId" ON "User"
FOR EACH ROW EXECUTE FUNCTION "enforce_user_selected_avatar"();

-- A background preference may reference only an active owned background or a published system background.
CREATE OR REPLACE FUNCTION "enforce_background_preference_media"()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  asset_row "MediaAsset"%ROWTYPE;
BEGIN
  SELECT * INTO asset_row FROM "MediaAsset" WHERE "id" = NEW."mediaAssetId";
  IF NOT FOUND THEN RETURN NEW; END IF;
  IF asset_row."category" <> 'BACKGROUND'::"MediaCategory"
    OR asset_row."status" <> 'ACTIVE'::"MediaAssetStatus"
    OR NOT (
      (asset_row."source" = 'USER_UPLOAD'::"MediaSource" AND asset_row."ownerUserId" = NEW."userId")
      OR (asset_row."source" = 'SYSTEM'::"MediaSource" AND asset_row."visibility" = 'PUBLIC'::"MediaVisibility" AND asset_row."publishedAt" IS NOT NULL)
    ) THEN
    RAISE EXCEPTION 'Background preference must reference an active owned background or published system background'
      USING ERRCODE = '23514', CONSTRAINT = 'BackgroundPreference_media_policy_check';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "BackgroundPreference_media_guard"
BEFORE INSERT OR UPDATE OF "userId", "mediaAssetId" ON "BackgroundPreference"
FOR EACH ROW EXECUTE FUNCTION "enforce_background_preference_media"();

-- Reservations must belong to the owner of the pending upload object.
CREATE OR REPLACE FUNCTION "enforce_media_upload_reservation_owner"()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  upload_owner UUID;
  upload_source "MediaSource";
  replaced_owner UUID;
  replaced_status "MediaAssetStatus";
BEGIN
  SELECT "ownerUserId", "source" INTO upload_owner, upload_source
    FROM "MediaAsset" WHERE "id" = NEW."assetId";
  IF upload_owner IS NULL OR upload_owner <> NEW."userId" OR upload_source <> 'USER_UPLOAD'::"MediaSource" THEN
    RAISE EXCEPTION 'Upload reservation must reference a user-owned upload asset'
      USING ERRCODE = '23514', CONSTRAINT = 'MediaUploadReservation_owner_check';
  END IF;
  IF NEW."replacesAssetId" IS NOT NULL THEN
    SELECT "ownerUserId", "status" INTO replaced_owner, replaced_status
      FROM "MediaAsset" WHERE "id" = NEW."replacesAssetId";
    IF replaced_owner IS DISTINCT FROM NEW."userId"
      OR replaced_status <> 'ACTIVE'::"MediaAssetStatus" THEN
      RAISE EXCEPTION 'Replacement target must be an active asset owned by the same user'
        USING ERRCODE = '23514', CONSTRAINT = 'MediaUploadReservation_replacement_owner_check';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "MediaUploadReservation_owner_guard"
BEFORE INSERT OR UPDATE OF "userId", "assetId", "replacesAssetId"
ON "MediaUploadReservation" FOR EACH ROW
EXECUTE FUNCTION "enforce_media_upload_reservation_owner"();

-- Never invalidate or reassign an asset while it remains selected by an account.
CREATE OR REPLACE FUNCTION "prevent_invalidation_of_selected_media"()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."status" <> 'ACTIVE'::"MediaAssetStatus"
    OR NEW."category" IS DISTINCT FROM OLD."category"
    OR NEW."source" IS DISTINCT FROM OLD."source"
    OR NEW."ownerUserId" IS DISTINCT FROM OLD."ownerUserId"
    OR NEW."visibility" IS DISTINCT FROM OLD."visibility"
    OR NEW."publishedAt" IS DISTINCT FROM OLD."publishedAt" THEN
    IF EXISTS (SELECT 1 FROM "User" WHERE "avatarMediaAssetId" = OLD."id")
      OR EXISTS (SELECT 1 FROM "BackgroundPreference" WHERE "mediaAssetId" = OLD."id") THEN
      RAISE EXCEPTION 'Selected media cannot be invalidated until its references are switched or removed'
        USING ERRCODE = '23514', CONSTRAINT = 'MediaAsset_selected_reference_guard';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "MediaAsset_selected_reference_guard"
BEFORE UPDATE OF "status", "category", "source", "ownerUserId", "visibility", "publishedAt"
ON "MediaAsset" FOR EACH ROW
EXECUTE FUNCTION "prevent_invalidation_of_selected_media"();
