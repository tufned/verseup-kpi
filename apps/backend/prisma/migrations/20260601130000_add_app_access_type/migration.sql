CREATE TYPE "UserAppAccessType" AS ENUM ('pro', 'teams');

ALTER TABLE "AppAccess"
ADD COLUMN "accessType" "UserAppAccessType" NOT NULL DEFAULT 'pro';

UPDATE "AppAccess"
SET "accessType" = 'pro';

CREATE INDEX "AppAccess_accessType_idx" ON "AppAccess"("accessType");
