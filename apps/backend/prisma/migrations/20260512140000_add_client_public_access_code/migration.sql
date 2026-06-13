ALTER TABLE "Client" ADD COLUMN "publicAccessCode" TEXT;

UPDATE "Client"
SET "publicAccessCode" = (
  SELECT string_agg(substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', floor(random() * 32 + 1)::int, 1), '')
  FROM generate_series(1, 8)
  WHERE "Client"."id" IS NOT NULL
)
WHERE "publicAccessCode" IS NULL;

ALTER TABLE "Client" ALTER COLUMN "publicAccessCode" SET NOT NULL;
