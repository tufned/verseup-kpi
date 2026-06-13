-- Move selected offer identity away from a Prisma enum so new offers do not require enum migrations.
ALTER TABLE "AppAccess" RENAME COLUMN "offer" TO "offerKey";
ALTER TABLE "AppAccess" ALTER COLUMN "offerKey" TYPE TEXT USING "offerKey"::text;

-- Store the exact pricing terms accepted/requested by the user.
ALTER TABLE "AppAccess"
ADD COLUMN "currentPeriodPriceCents" INTEGER,
ADD COLUMN "renewalPriceCents" INTEGER,
ADD COLUMN "renewalPriceAfterPromoCents" INTEGER,
ADD COLUMN "promoEndsAt" TIMESTAMP(3),
ADD COLUMN "billingPeriodDays" INTEGER NOT NULL DEFAULT 30,
ADD COLUMN "priceLockedAt" TIMESTAMP(3);

-- Preserve existing early-access selections as the current public lifetime discount offer.
UPDATE "AppAccess"
SET
  "offerKey" = 'lifetime_discount_40',
  "currentPeriodPriceCents" = 0,
  "renewalPriceCents" = 1800,
  "renewalPriceAfterPromoCents" = NULL,
  "promoEndsAt" = NULL,
  "billingPeriodDays" = 30,
  "priceLockedAt" = COALESCE("updatedAt", CURRENT_TIMESTAMP)
WHERE "offerKey" = 'lifetime_discount';

CREATE INDEX "AppAccess_offerKey_idx" ON "AppAccess"("offerKey");

DROP TYPE IF EXISTS "UserAppAccessOffer";
