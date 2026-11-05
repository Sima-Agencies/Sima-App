CREATE TABLE IF NOT EXISTS sima_lead_forms(token TEXT PRIMARY KEY,workspace_id TEXT NOT NULL UNIQUE,enabled INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS sima_lead_entries(id TEXT PRIMARY KEY,token TEXT NOT NULL,name TEXT NOT NULL,email TEXT NOT NULL,phone TEXT NOT NULL,body TEXT NOT NULL,created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS sima_lead_entries_token ON sima_lead_entries(token,created_at);
--> statement-breakpoint
