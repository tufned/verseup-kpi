-- AlterTable: allow appointment notifications to be assigned to staff inboxes.
ALTER TABLE "Notification" ADD COLUMN "staffId" INTEGER;

-- CreateIndex
CREATE INDEX "Notification_staffId_idx" ON "Notification"("staffId");

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;
