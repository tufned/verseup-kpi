ALTER TABLE "AppAccess"
ADD COLUMN "staffSeatLimit" INTEGER;

UPDATE "AppAccess"
SET "staffSeatLimit" = 0
WHERE "accessType" = 'pro';

UPDATE "AppAccess"
SET "staffSeatLimit" = 5
WHERE "accessType" = 'teams';
