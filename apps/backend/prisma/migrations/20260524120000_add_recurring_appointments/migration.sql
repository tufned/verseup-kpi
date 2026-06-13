ALTER TABLE "ClientOffering" DROP COLUMN IF EXISTS "stableTimes";
ALTER TABLE "ClientGroup" DROP COLUMN IF EXISTS "stableTimes";

CREATE TABLE "AppointmentSeries" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "groupId" INTEGER,
    "clientOfferingId" INTEGER,
    "offeringId" INTEGER NOT NULL,
    "type" "AppointmentType" NOT NULL,
    "timeZone" TEXT NOT NULL,
    "weekdays" JSONB NOT NULL DEFAULT '[]',
    "startTime" TEXT NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "startDateKey" TEXT NOT NULL,
    "endsBeforeDateKey" TEXT,
    "topic" TEXT NOT NULL,
    "note" TEXT,
    "publicNote" TEXT,
    "lastGeneratedUntilDateKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AppointmentSeries_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AppointmentSeriesException" (
    "id" SERIAL NOT NULL,
    "seriesId" INTEGER NOT NULL,
    "occurrenceDateKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AppointmentSeriesException_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Appointment"
ADD COLUMN "seriesId" INTEGER,
ADD COLUMN "seriesOccurrenceDateKey" TEXT;

CREATE INDEX "AppointmentSeries_userId_idx" ON "AppointmentSeries"("userId");
CREATE INDEX "AppointmentSeries_groupId_idx" ON "AppointmentSeries"("groupId");
CREATE INDEX "AppointmentSeries_clientOfferingId_idx" ON "AppointmentSeries"("clientOfferingId");
CREATE INDEX "AppointmentSeries_offeringId_idx" ON "AppointmentSeries"("offeringId");
CREATE INDEX "AppointmentSeries_endsBeforeDateKey_idx" ON "AppointmentSeries"("endsBeforeDateKey");
CREATE INDEX "AppointmentSeriesException_seriesId_idx" ON "AppointmentSeriesException"("seriesId");
CREATE UNIQUE INDEX "AppointmentSeriesException_seriesId_occurrenceDateKey_key" ON "AppointmentSeriesException"("seriesId", "occurrenceDateKey");
CREATE INDEX "Appointment_seriesId_idx" ON "Appointment"("seriesId");
CREATE UNIQUE INDEX "Appointment_seriesId_seriesOccurrenceDateKey_key" ON "Appointment"("seriesId", "seriesOccurrenceDateKey");

ALTER TABLE "AppointmentSeries"
ADD CONSTRAINT "AppointmentSeries_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AppointmentSeries"
ADD CONSTRAINT "AppointmentSeries_groupId_fkey"
FOREIGN KEY ("groupId") REFERENCES "ClientGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "AppointmentSeries"
ADD CONSTRAINT "AppointmentSeries_clientOfferingId_fkey"
FOREIGN KEY ("clientOfferingId") REFERENCES "ClientOffering"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "AppointmentSeries"
ADD CONSTRAINT "AppointmentSeries_offeringId_fkey"
FOREIGN KEY ("offeringId") REFERENCES "Offering"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "AppointmentSeriesException"
ADD CONSTRAINT "AppointmentSeriesException_seriesId_fkey"
FOREIGN KEY ("seriesId") REFERENCES "AppointmentSeries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Appointment"
ADD CONSTRAINT "Appointment_seriesId_fkey"
FOREIGN KEY ("seriesId") REFERENCES "AppointmentSeries"("id") ON DELETE SET NULL ON UPDATE CASCADE;
