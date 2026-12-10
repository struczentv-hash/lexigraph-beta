-- Retain hashes of consumed refresh tokens so replay can be attributed to and revoke its session.
CREATE TABLE "RefreshTokenUse" (
    "id" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "usedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RefreshTokenUse_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "RefreshTokenUse_tokenHash_key"
ON "RefreshTokenUse"("tokenHash");

CREATE INDEX "RefreshTokenUse_sessionId_idx"
ON "RefreshTokenUse"("sessionId");

ALTER TABLE "RefreshTokenUse"
ADD CONSTRAINT "RefreshTokenUse_sessionId_fkey"
FOREIGN KEY ("sessionId") REFERENCES "AuthSession"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
