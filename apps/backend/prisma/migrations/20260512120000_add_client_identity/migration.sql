CREATE TABLE "ClientIdentity" (
    "id" SERIAL NOT NULL,
    "googleSub" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "displayName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClientIdentity_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ClientIdentity_googleSub_key" ON "ClientIdentity"("googleSub");

ALTER TABLE "Client" ADD COLUMN "clientIdentityId" INTEGER;

CREATE INDEX "Client_clientIdentityId_idx" ON "Client"("clientIdentityId");

ALTER TABLE "Client" ADD CONSTRAINT "Client_clientIdentityId_fkey" FOREIGN KEY ("clientIdentityId") REFERENCES "ClientIdentity"("id") ON DELETE SET NULL ON UPDATE CASCADE;
