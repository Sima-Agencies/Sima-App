CREATE TABLE IF NOT EXISTS mailbox_connections (
  id TEXT PRIMARY KEY NOT NULL,
  workspace_id TEXT NOT NULL,
  provider TEXT NOT NULL CHECK(provider IN ('gmail','outlook')),
  account_email TEXT NOT NULL,
  scopes TEXT NOT NULL,
  token_ciphertext TEXT NOT NULL,
  token_iv TEXT NOT NULL,
  settings TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'connected',
  last_synced_at INTEGER,
  history_cursor TEXT NOT NULL DEFAULT '',
  next_sync_at INTEGER NOT NULL DEFAULT 0,
  last_error TEXT NOT NULL DEFAULT '',
  lease_id TEXT,
  UNIQUE(workspace_id, provider)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS mailbox_sync_due ON mailbox_connections(status,next_sync_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS mailbox_oauth_attempts (
  state_hash TEXT PRIMARY KEY NOT NULL,
  workspace_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  selection TEXT NOT NULL,
  provider TEXT NOT NULL,
  verifier TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS whatsapp_connections (
  workspace_id TEXT PRIMARY KEY NOT NULL,
  phone_number_id TEXT NOT NULL UNIQUE,
  waba_id TEXT NOT NULL,
  token_ciphertext TEXT NOT NULL,
  token_iv TEXT NOT NULL,
  consent_code TEXT NOT NULL,
  display_phone TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'connected',
  last_received_at INTEGER
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS inbound_messages (
  id TEXT PRIMARY KEY NOT NULL,
  workspace_id TEXT NOT NULL,
  source TEXT NOT NULL CHECK(source IN ('gmail','outlook','whatsapp')),
  connection_id TEXT NOT NULL,
  provider_message_id TEXT NOT NULL,
  thread_key TEXT NOT NULL DEFAULT '',
  sender TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL DEFAULT '',
  extracted_text TEXT NOT NULL DEFAULT '',
  attachment_names TEXT NOT NULL DEFAULT '[]',
  media_ref TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '',
  received_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  UNIQUE(workspace_id,source,connection_id,provider_message_id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS inbox_by_workspace ON inbound_messages(workspace_id,status,received_at DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS inbox_retention ON inbound_messages(expires_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS inbox_sender_feedback (
  workspace_id TEXT NOT NULL,
  source TEXT NOT NULL,
  sender TEXT NOT NULL,
  ignored_at INTEGER NOT NULL,
  PRIMARY KEY(workspace_id,source,sender)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS whatsapp_sender_preferences (
  workspace_id TEXT NOT NULL,
  phone TEXT NOT NULL,
  opted_in INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(workspace_id,phone)
);
