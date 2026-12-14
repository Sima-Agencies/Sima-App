CREATE TABLE IF NOT EXISTS intake_proposals (
 id TEXT PRIMARY KEY NOT NULL,
 workspace_id TEXT NOT NULL,
 source_hash TEXT NOT NULL,
 source_text TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'review',
 created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL,
 UNIQUE(workspace_id, source_hash)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS intake_proposal_expiry ON intake_proposals(expires_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS audit_log (
 id TEXT PRIMARY KEY NOT NULL,workspace_id TEXT NOT NULL,actor_id TEXT NOT NULL,
 action TEXT NOT NULL,object_ref TEXT NOT NULL,occurred_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS audit_log_workspace ON audit_log(workspace_id,occurred_at);
