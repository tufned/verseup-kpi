ALTER TABLE "User"
ADD COLUMN "clientRescheduleNoticeHours" INTEGER,
ADD COLUMN "appointmentGapMinutes" INTEGER NOT NULL DEFAULT 0;
