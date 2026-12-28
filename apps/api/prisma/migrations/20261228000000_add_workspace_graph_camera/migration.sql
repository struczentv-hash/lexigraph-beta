CREATE TABLE "WorkspaceGraphCamera" (
  "workspaceId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "x" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "y" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "scale" DOUBLE PRECISION NOT NULL DEFAULT 1,
  "revision" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WorkspaceGraphCamera_pkey" PRIMARY KEY ("workspaceId"),
  CONSTRAINT "WorkspaceGraphCamera_workspaceId_userId_key" UNIQUE ("workspaceId", "userId"),
  CONSTRAINT "WorkspaceGraphCamera_x_finite_check" CHECK ("x" >= -1000000000 AND "x" <= 1000000000),
  CONSTRAINT "WorkspaceGraphCamera_y_finite_check" CHECK ("y" >= -1000000000 AND "y" <= 1000000000),
  CONSTRAINT "WorkspaceGraphCamera_scale_check" CHECK ("scale" >= 0.45 AND "scale" <= 3),
  CONSTRAINT "WorkspaceGraphCamera_revision_check" CHECK ("revision" >= 1)
);

CREATE INDEX "WorkspaceGraphCamera_userId_idx" ON "WorkspaceGraphCamera"("userId");

ALTER TABLE "WorkspaceGraphCamera"
  ADD CONSTRAINT "WorkspaceGraphCamera_workspaceId_userId_fkey"
  FOREIGN KEY ("workspaceId", "userId")
  REFERENCES "Workspace"("id", "userId")
  ON DELETE CASCADE ON UPDATE CASCADE;