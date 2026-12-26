-- Candidate only; requires construction_item schema and deployment approval.
CREATE TABLE IF NOT EXISTS construction_reminder (
 reminder_key TEXT PRIMARY KEY,
 item_id TEXT NOT NULL REFERENCES construction_item(id),
 reason TEXT NOT NULL CHECK(reason IN ('failure','critical','stalled','outstanding')),
 due_at INTEGER NOT NULL,
 created_at INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','sent','failed')),
 attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts>=0),
 lease_until INTEGER,
 sent_at INTEGER
);
CREATE INDEX IF NOT EXISTS construction_reminder_due ON construction_reminder(status,due_at);
