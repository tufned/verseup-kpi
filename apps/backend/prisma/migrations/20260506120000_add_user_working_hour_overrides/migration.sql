ALTER TABLE "User"
ADD COLUMN "workingHourOverrides" JSONB NOT NULL DEFAULT '[]';
