ALTER TABLE "User" ADD COLUMN "isPublicProfileEnabled" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "Offering" ADD COLUMN "currency" TEXT NOT NULL DEFAULT 'UAH';

CREATE TABLE "Testimonial" (
  "id" SERIAL NOT NULL,
  "userId" INTEGER NOT NULL,
  "authorName" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "Testimonial_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Testimonial_userId_idx" ON "Testimonial"("userId");

ALTER TABLE "Testimonial"
ADD CONSTRAINT "Testimonial_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
