-- AlterTable
ALTER TABLE "StaffEarning" ADD COLUMN     "note" TEXT,
ALTER COLUMN "paymentTransactionId" DROP NOT NULL;
