-- Monthly account-level guard for the application's share of R2 operation allowances.
-- This is an application-side best-effort meter, not a Cloudflare billing hard limit.
CREATE TABLE "MediaUsageMeter" (
  "id" UUID NOT NULL,
  "monthStart" DATE NOT NULL,
  "classAOperations" INTEGER NOT NULL DEFAULT 0,
  "classBOperations" INTEGER NOT NULL DEFAULT 0,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MediaUsageMeter_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "MediaUsageMeter_monthStart_key" UNIQUE ("monthStart"),
  CONSTRAINT "MediaUsageMeter_classA_nonnegative_check" CHECK ("classAOperations" >= 0),
  CONSTRAINT "MediaUsageMeter_classB_nonnegative_check" CHECK ("classBOperations" >= 0)
);
