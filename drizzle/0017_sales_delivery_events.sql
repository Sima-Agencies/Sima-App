CREATE TABLE IF NOT EXISTS invoice_delivery_events (
 workspace_id TEXT NOT NULL,
 invoice_id TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('viewed','reminder_prepared')),
 occurred_at TEXT NOT NULL,
 PRIMARY KEY(workspace_id,invoice_id,kind)
);
