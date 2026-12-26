CREATE TABLE IF NOT EXISTS construction_access_grant (
 subject TEXT NOT NULL,
 app_id TEXT NOT NULL,
 granted_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL CHECK(expires_at > granted_at),
 revoked_at INTEGER,
 PRIMARY KEY(subject,app_id)
);
