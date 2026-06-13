-- AlterTable: add soft archive marker for clients.
ALTER TABLE "Client" ADD COLUMN "archivedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Client_userId_archivedAt_idx" ON "Client"("userId", "archivedAt");
