CREATE TABLE IF NOT EXISTS sima_workspace_access (id text PRIMARY KEY NOT NULL, workspace_id text NOT NULL, email text NOT NULL, role text NOT NULL, created_at text NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS sima_access_unique ON sima_workspace_access(workspace_id,email);
CREATE TABLE IF NOT EXISTS sima_invoice_shares (id text PRIMARY KEY NOT NULL, workspace_id text NOT NULL, invoice_id text NOT NULL, token_hash text NOT NULL, expires_at text NOT NULL, data text NOT NULL, revoked integer NOT NULL DEFAULT 0);
CREATE UNIQUE INDEX IF NOT EXISTS sima_share_token ON sima_invoice_shares(token_hash);
