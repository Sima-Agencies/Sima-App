CREATE TABLE IF NOT EXISTS sima_account_tokens (
 token_hash TEXT PRIMARY KEY NOT NULL,
 account_id TEXT NOT NULL,
 purpose TEXT NOT NULL CHECK(purpose IN ('reset','verify')),
 expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS sima_account_tokens_account ON sima_account_tokens(account_id,purpose);
