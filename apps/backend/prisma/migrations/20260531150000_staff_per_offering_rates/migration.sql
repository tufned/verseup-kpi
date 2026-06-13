-- CreateEnum
CREATE TYPE "StaffCompensationMode" AS ENUM ('percent', 'fixed');

-- AlterTable: StaffEarning compensation snapshot
ALTER TABLE "StaffEarning"
    ADD COLUMN     "compensationMode" "StaffCompensationMode" NOT NULL DEFAULT 'percent',
    ADD COLUMN     "unitRate" DECIMAL(12,2),
    ALTER COLUMN "commissionPercent" DROP NOT NULL;

-- CreateTable
CREATE TABLE "StaffOfferingRate" (
    "id" SERIAL NOT NULL,
    "staffId" INTEGER NOT NULL,
    "offeringId" INTEGER NOT NULL,
    "mode" "StaffCompensationMode" NOT NULL,
    "value" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StaffOfferingRate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StaffOfferingRate_staffId_idx" ON "StaffOfferingRate"("staffId");

-- CreateIndex
CREATE INDEX "StaffOfferingRate_offeringId_idx" ON "StaffOfferingRate"("offeringId");

-- CreateIndex
CREATE UNIQUE INDEX "StaffOfferingRate_staffId_offeringId_key" ON "StaffOfferingRate"("staffId", "offeringId");

-- AddForeignKey
ALTER TABLE "StaffOfferingRate" ADD CONSTRAINT "StaffOfferingRate_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffOfferingRate" ADD CONSTRAINT "StaffOfferingRate_offeringId_fkey" FOREIGN KEY ("offeringId") REFERENCES "Offering"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill existing staff commission into per-offering percent rates (preserve prior behavior).
INSERT INTO "StaffOfferingRate" ("staffId", "offeringId", "mode", "value", "createdAt", "updatedAt")
SELECT DISTINCT assigned."staffId", assigned."offeringId", 'percent'::"StaffCompensationMode", s."commissionPercent", NOW(), NOW()
FROM "Staff" s
JOIN (
    SELECT "staffId", "offeringId" FROM "ClientOffering" WHERE "staffId" IS NOT NULL
    UNION
    SELECT "staffId", "offeringId" FROM "ClientGroup" WHERE "staffId" IS NOT NULL
) assigned ON assigned."staffId" = s."id"
ON CONFLICT ("staffId", "offeringId") DO NOTHING;

-- AlterTable: drop legacy global commission
ALTER TABLE "Staff" DROP COLUMN "commissionPercent";
