CREATE TABLE sima_auth_users(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,name TEXT NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE sima_auth_challenges(token_hash TEXT PRIMARY KEY,email TEXT NOT NULL,name TEXT NOT NULL,expires_at INTEGER NOT NULL);
CREATE TABLE sima_auth_sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES sima_auth_users(id),expires_at INTEGER NOT NULL);
CREATE TABLE sima_auth_limits(key TEXT PRIMARY KEY,window INTEGER NOT NULL,count INTEGER NOT NULL);
CREATE INDEX sima_sessions_expiry ON sima_auth_sessions(expires_at);
