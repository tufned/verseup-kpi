-- CreateEnum
CREATE TYPE "VocabularyCardStatus" AS ENUM ('new', 'learning', 'known');

-- CreateTable
CREATE TABLE "VocabularySet" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "sourceLanguage" TEXT,
    "targetLanguage" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VocabularySet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularyCard" (
    "id" SERIAL NOT NULL,
    "setId" INTEGER NOT NULL,
    "term" TEXT NOT NULL,
    "definition" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "distractors" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VocabularyCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularySetLink" (
    "id" SERIAL NOT NULL,
    "setId" INTEGER NOT NULL,
    "appointmentId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VocabularySetLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularyCardProgress" (
    "id" SERIAL NOT NULL,
    "cardId" INTEGER NOT NULL,
    "clientId" INTEGER NOT NULL,
    "status" "VocabularyCardStatus" NOT NULL DEFAULT 'new',
    "correctCount" INTEGER NOT NULL DEFAULT 0,
    "lastReviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VocabularyCardProgress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VocabularySet_userId_idx" ON "VocabularySet"("userId");

-- CreateIndex
CREATE INDEX "VocabularyCard_setId_idx" ON "VocabularyCard"("setId");

-- CreateIndex
CREATE INDEX "VocabularySetLink_setId_idx" ON "VocabularySetLink"("setId");

-- CreateIndex
CREATE INDEX "VocabularySetLink_appointmentId_idx" ON "VocabularySetLink"("appointmentId");

-- CreateIndex
CREATE UNIQUE INDEX "VocabularySetLink_setId_appointmentId_key" ON "VocabularySetLink"("setId", "appointmentId");

-- CreateIndex
CREATE INDEX "VocabularyCardProgress_cardId_idx" ON "VocabularyCardProgress"("cardId");

-- CreateIndex
CREATE INDEX "VocabularyCardProgress_clientId_idx" ON "VocabularyCardProgress"("clientId");

-- CreateIndex
CREATE UNIQUE INDEX "VocabularyCardProgress_cardId_clientId_key" ON "VocabularyCardProgress"("cardId", "clientId");

-- AddForeignKey
ALTER TABLE "VocabularySet" ADD CONSTRAINT "VocabularySet_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyCard" ADD CONSTRAINT "VocabularyCard_setId_fkey" FOREIGN KEY ("setId") REFERENCES "VocabularySet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularySetLink" ADD CONSTRAINT "VocabularySetLink_setId_fkey" FOREIGN KEY ("setId") REFERENCES "VocabularySet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularySetLink" ADD CONSTRAINT "VocabularySetLink_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyCardProgress" ADD CONSTRAINT "VocabularyCardProgress_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "VocabularyCard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyCardProgress" ADD CONSTRAINT "VocabularyCardProgress_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;
