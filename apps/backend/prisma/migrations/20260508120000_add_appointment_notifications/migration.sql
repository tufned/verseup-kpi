ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'appointment_cancelled_by_client';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'appointment_rescheduled_by_client';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'appointment_cancelled_by_user';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'appointment_rescheduled_by_user';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'appointment_upcoming_reminder';

ALTER TABLE "Appointment"
ADD COLUMN "clientReminderSentAt" TIMESTAMP(3);

ALTER TABLE "Notification"
ADD COLUMN "appointmentId" INTEGER,
ADD COLUMN "data" JSONB NOT NULL DEFAULT '{}';

ALTER TABLE "Notification"
ADD CONSTRAINT "Notification_appointmentId_fkey"
FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "Appointment_clientReminderSentAt_idx" ON "Appointment"("clientReminderSentAt");
CREATE INDEX "Notification_appointmentId_idx" ON "Notification"("appointmentId");
