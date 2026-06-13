/*
  Warnings:

  - You are about to drop the column `isActive` on the `Staff` table. All the data in the column will be lost.
  - You are about to drop the column `phone` on the `Staff` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Staff" DROP COLUMN "isActive",
DROP COLUMN "phone",
ADD COLUMN     "avatar" TEXT,
ADD COLUMN     "instagram" TEXT,
ADD COLUMN     "telegram" TEXT,
ADD COLUMN     "whatsapp" TEXT;
