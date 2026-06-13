-- Merge StaffIdentity into Staff: drop the legacy identity table and FK column if present.
ALTER TABLE "Staff" DROP COLUMN IF EXISTS "staffIdentityId";

DROP TABLE IF EXISTS "StaffIdentity";
