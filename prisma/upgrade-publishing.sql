-- Apply once to existing PostPause databases before deploying the new client.
ALTER TABLE "ScheduledPost" ADD COLUMN IF NOT EXISTS "publishResult" JSONB;
CREATE INDEX IF NOT EXISTS "ScheduledPost_userId_status_scheduledAt_idx"
    ON "ScheduledPost" ("userId", "status", "scheduledAt");
