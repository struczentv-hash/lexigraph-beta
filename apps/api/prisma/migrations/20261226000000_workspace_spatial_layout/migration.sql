CREATE TABLE "WorkspaceNodePosition" (
  "id" UUID NOT NULL,
  "workspaceId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "wordProfileId" UUID NOT NULL,
  "senseNodeId" UUID NOT NULL,
  "x" DOUBLE PRECISION NOT NULL,
  "y" DOUBLE PRECISION NOT NULL,
  "isAnchor" BOOLEAN NOT NULL DEFAULT false,
  "revision" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WorkspaceNodePosition_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "WorkspaceNodePosition_workspaceId_userId_fkey" FOREIGN KEY ("workspaceId", "userId") REFERENCES "Workspace"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "WorkspaceNodePosition_wordProfileId_userId_fkey" FOREIGN KEY ("wordProfileId", "userId") REFERENCES "WordProfile"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "WorkspaceNodePosition_senseNodeId_wordProfileId_fkey" FOREIGN KEY ("senseNodeId", "wordProfileId") REFERENCES "SenseNode"("id", "wordProfileId") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "WorkspaceNodePosition_workspaceId_senseNodeId_key" ON "WorkspaceNodePosition"("workspaceId", "senseNodeId");
CREATE INDEX "WorkspaceNodePosition_userId_workspaceId_idx" ON "WorkspaceNodePosition"("userId", "workspaceId");

CREATE TABLE "WorkspaceClusterPosition" (
  "id" UUID NOT NULL,
  "workspaceId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "clusterId" UUID NOT NULL,
  "x" DOUBLE PRECISION NOT NULL,
  "y" DOUBLE PRECISION NOT NULL,
  "isAnchor" BOOLEAN NOT NULL DEFAULT false,
  "revision" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WorkspaceClusterPosition_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "WorkspaceClusterPosition_workspaceId_userId_fkey" FOREIGN KEY ("workspaceId", "userId") REFERENCES "Workspace"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "WorkspaceClusterPosition_clusterId_userId_fkey" FOREIGN KEY ("clusterId", "userId") REFERENCES "Cluster"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "WorkspaceClusterPosition_workspaceId_clusterId_key" ON "WorkspaceClusterPosition"("workspaceId", "clusterId");
CREATE INDEX "WorkspaceClusterPosition_userId_workspaceId_idx" ON "WorkspaceClusterPosition"("userId", "workspaceId");
