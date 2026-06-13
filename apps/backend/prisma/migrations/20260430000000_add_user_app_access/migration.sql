-- CreateEnum
CREATE TYPE "UserAppAccessStatus" AS ENUM ('trialing', 'payment_required', 'pending_manual_review', 'active');

-- CreateEnum
CREATE TYPE "UserAppAccessOffer" AS ENUM ('one_month_free', 'lifetime_discount');

-- AlterTable
ALTER TABLE "User"
ADD COLUMN "appAccessStatus" "UserAppAccessStatus" NOT NULL DEFAULT 'trialing',
ADD COLUMN "appTrialStartedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "appTrialEndsAt" TIMESTAMP(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP + interval '7 days'),
ADD COLUMN "appTrialReminderSentAt" TIMESTAMP(3),
ADD COLUMN "appAccessOffer" "UserAppAccessOffer",
ADD COLUMN "appAccessContactEmail" TEXT,
ADD COLUMN "appAccessContactTelegram" TEXT,
ADD COLUMN "appAccessRequestedAt" TIMESTAMP(3),
ADD COLUMN "appAccessApprovedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "User_appAccessStatus_appTrialEndsAt_idx" ON "User"("appAccessStatus", "appTrialEndsAt");

-- CreateIndex
CREATE INDEX "User_appTrialReminderSentAt_idx" ON "User"("appTrialReminderSentAt");
