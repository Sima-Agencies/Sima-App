CREATE TABLE IF NOT EXISTS email_outbox (
  id TEXT PRIMARY KEY NOT NULL,
  workspace_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('booking_owner','booking_client')),
  "to" TEXT NOT NULL,
  subject TEXT NOT NULL,
  body_ref TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending','sending','accepted','failed','skipped')),
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_at INTEGER,
  last_error TEXT NOT NULL DEFAULT '',
  sent_at INTEGER,
  lease_id TEXT,
  UNIQUE(workspace_id, kind, body_ref)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS email_outbox_due ON email_outbox(next_attempt_at) WHERE status IN ('pending','sending');
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS email_outbox_booking ON email_outbox(workspace_id, body_ref);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS lead_monitor_runs (workspace_id TEXT PRIMARY KEY NOT NULL,next_check_at INTEGER NOT NULL);
