CREATE TABLE IF NOT EXISTS construction_application_grant (
 subject TEXT NOT NULL CHECK(length(subject) BETWEEN 1 AND 256),
 app_id TEXT NOT NULL CHECK(length(app_id) BETWEEN 1 AND 128),
 expires_at INTEGER NOT NULL,
 revoked_at INTEGER,
 PRIMARY KEY(subject,app_id)
);
