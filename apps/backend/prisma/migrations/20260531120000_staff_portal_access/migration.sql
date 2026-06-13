-- AlterTable: add new staff portal columns (publicToken/publicAccessCode nullable for backfill)
ALTER TABLE "Staff"
    ADD COLUMN "publicToken" TEXT,
    ADD COLUMN "publicAccessCode" TEXT,
    ADD COLUMN "googleSub" TEXT,
    ADD COLUMN "googleEmail" TEXT,
    ADD COLUMN "language" "Language" NOT NULL DEFAULT 'uk',
    ADD COLUMN "timeZone" TEXT NOT NULL DEFAULT 'Europe/Kyiv',
    ADD COLUMN "workingHours" JSONB NOT NULL DEFAULT '[]',
    ADD COLUMN "workingHourOverrides" JSONB NOT NULL DEFAULT '[]';

-- Backfill existing rows with unique tokens and access codes
UPDATE "Staff"
SET "publicToken" = REPLACE(gen_random_uuid()::text, '-', '')
WHERE "publicToken" IS NULL;

UPDATE "Staff"
SET "publicAccessCode" = UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', '') FROM 1 FOR 6))
WHERE "publicAccessCode" IS NULL;

-- Enforce NOT NULL now that existing rows are populated
ALTER TABLE "Staff"
    ALTER COLUMN "publicToken" SET NOT NULL,
    ALTER COLUMN "publicAccessCode" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Staff_publicToken_key" ON "Staff"("publicToken");

-- CreateIndex
CREATE UNIQUE INDEX "Staff_googleSub_key" ON "Staff"("googleSub");
