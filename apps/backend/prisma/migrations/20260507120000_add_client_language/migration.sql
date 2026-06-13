CREATE TYPE "Language" AS ENUM ('uk', 'en');

ALTER TABLE "Client"
ADD COLUMN "language" "Language" NOT NULL DEFAULT 'uk';
