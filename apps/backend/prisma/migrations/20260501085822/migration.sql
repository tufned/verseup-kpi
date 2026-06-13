-- CreateTable
CREATE TABLE "AppAccess" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "status" "UserAppAccessStatus" NOT NULL DEFAULT 'trialing',
    "offer" "UserAppAccessOffer",
    "startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endsAt" TIMESTAMP(3),
    "reminderSentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AppAccess_pkey" PRIMARY KEY ("id")
);

-- Preserve existing trial/access state while moving it out of User.
INSERT INTO "AppAccess" (
    "userId",
    "status",
    "offer",
    "startsAt",
    "endsAt",
    "reminderSentAt",
    "createdAt",
    "updatedAt"
)
SELECT
    "id",
    "appAccessStatus",
    CASE
        WHEN "appAccessOffer"::text = 'lifetime_discount' THEN "appAccessOffer"
        ELSE NULL
    END,
    "appTrialStartedAt",
    CASE
        WHEN "appAccessStatus" = 'active' THEN NULL
        ELSE "appTrialEndsAt"
    END,
    "appTrialReminderSentAt",
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "User";

-- CreateIndex
CREATE UNIQUE INDEX "AppAccess_userId_key" ON "AppAccess"("userId");

-- CreateIndex
CREATE INDEX "AppAccess_status_endsAt_idx" ON "AppAccess"("status", "endsAt");

-- CreateIndex
CREATE INDEX "AppAccess_reminderSentAt_idx" ON "AppAccess"("reminderSentAt");

-- AddForeignKey
ALTER TABLE "AppAccess" ADD CONSTRAINT "AppAccess_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- DropIndex
DROP INDEX IF EXISTS "User_appAccessStatus_appTrialEndsAt_idx";

-- DropIndex
DROP INDEX IF EXISTS "User_appTrialReminderSentAt_idx";

-- Drop flat app-access columns from User.
ALTER TABLE "User"
DROP COLUMN "appAccessStatus",
DROP COLUMN "appTrialStartedAt",
DROP COLUMN "appTrialEndsAt",
DROP COLUMN "appTrialReminderSentAt",
DROP COLUMN "appAccessOffer",
DROP COLUMN "appAccessContactEmail",
DROP COLUMN "appAccessContactTelegram",
DROP COLUMN "appAccessRequestedAt",
DROP COLUMN "appAccessApprovedAt";

-- Remove the deprecated one_month_free offer from the persisted enum.
ALTER TYPE "UserAppAccessOffer" RENAME TO "UserAppAccessOffer_old";
CREATE TYPE "UserAppAccessOffer" AS ENUM ('lifetime_discount');
ALTER TABLE "AppAccess" ALTER COLUMN "offer" TYPE "UserAppAccessOffer" USING ("offer"::text::"UserAppAccessOffer");
DROP TYPE "UserAppAccessOffer_old";
