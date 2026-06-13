-- Avoid invalidating an active session when a stale refresh token arrives
-- during a short overlap between concurrent requests.
ALTER TABLE "Session"
ADD COLUMN "previousRefreshTokenHash" TEXT,
ADD COLUMN "previousRefreshTokenExpiresAt" TIMESTAMP(3);

CREATE INDEX "Session_previousRefreshTokenExpiresAt_idx" ON "Session"("previousRefreshTokenExpiresAt");
