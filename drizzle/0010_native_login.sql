CREATE TABLE IF NOT EXISTS sima_login_sessions (token_hash TEXT PRIMARY KEY NOT NULL,user_id TEXT NOT NULL,email TEXT NOT NULL,name TEXT NOT NULL,expires_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS sima_login_attempts (key TEXT PRIMARY KEY NOT NULL,attempts INTEGER NOT NULL,expires_at INTEGER NOT NULL);
