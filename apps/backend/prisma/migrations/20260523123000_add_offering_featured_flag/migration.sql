-- AlterTable
ALTER TABLE "Offering" ADD COLUMN "isFeatured" BOOLEAN NOT NULL DEFAULT false;

-- Preserve the previous public-profile behavior by highlighting the first active service per tutor.
WITH first_active_offerings AS (
  SELECT id
  FROM (
    SELECT
      id,
      ROW_NUMBER() OVER (PARTITION BY "userId" ORDER BY "createdAt" ASC, id ASC) AS row_number
    FROM "Offering"
    WHERE "deletedAt" IS NULL AND "isActive" = true
  ) ranked_offerings
  WHERE row_number = 1
)
UPDATE "Offering"
SET "isFeatured" = true
WHERE id IN (SELECT id FROM first_active_offerings);
