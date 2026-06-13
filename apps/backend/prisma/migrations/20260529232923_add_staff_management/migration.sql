-- CreateEnum
CREATE TYPE "StaffEarningStatus" AS ENUM ('accrued', 'paid');

-- AlterTable
ALTER TABLE "Appointment" ADD COLUMN     "staffId" INTEGER;

-- AlterTable
ALTER TABLE "ClientGroup" ADD COLUMN     "staffId" INTEGER;

-- AlterTable
ALTER TABLE "ClientOffering" ADD COLUMN     "staffId" INTEGER;

-- CreateTable
CREATE TABLE "StaffEarning" (
    "id" SERIAL NOT NULL,
    "staffId" INTEGER NOT NULL,
    "paymentTransactionId" INTEGER NOT NULL,
    "clientOfferingId" INTEGER,
    "unitsCount" INTEGER NOT NULL,
    "commissionPercent" DECIMAL(5,2) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL,
    "status" "StaffEarningStatus" NOT NULL DEFAULT 'accrued',
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StaffEarning_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Staff" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "commissionPercent" DECIMAL(5,2) NOT NULL,
    "adminNote" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Staff_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StaffEarning_paymentTransactionId_key" ON "StaffEarning"("paymentTransactionId");

-- CreateIndex
CREATE INDEX "StaffEarning_staffId_idx" ON "StaffEarning"("staffId");

-- CreateIndex
CREATE INDEX "StaffEarning_status_idx" ON "StaffEarning"("status");

-- CreateIndex
CREATE INDEX "Staff_userId_idx" ON "Staff"("userId");

-- CreateIndex
CREATE INDEX "Appointment_staffId_idx" ON "Appointment"("staffId");

-- CreateIndex
CREATE INDEX "ClientGroup_staffId_idx" ON "ClientGroup"("staffId");

-- CreateIndex
CREATE INDEX "ClientOffering_staffId_idx" ON "ClientOffering"("staffId");

-- AddForeignKey
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientGroup" ADD CONSTRAINT "ClientGroup_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientOffering" ADD CONSTRAINT "ClientOffering_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffEarning" ADD CONSTRAINT "StaffEarning_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffEarning" ADD CONSTRAINT "StaffEarning_paymentTransactionId_fkey" FOREIGN KEY ("paymentTransactionId") REFERENCES "PaymentTransaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffEarning" ADD CONSTRAINT "StaffEarning_clientOfferingId_fkey" FOREIGN KEY ("clientOfferingId") REFERENCES "ClientOffering"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Staff" ADD CONSTRAINT "Staff_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
