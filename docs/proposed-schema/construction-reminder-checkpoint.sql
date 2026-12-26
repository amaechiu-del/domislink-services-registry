-- Candidate only. Requires approved schema rollout; no migration is executed.
CREATE TABLE IF NOT EXISTS construction_reminder_scan_checkpoint (
 id TEXT PRIMARY KEY CHECK(id='central'),
 cursor TEXT,
 revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0)
);
INSERT INTO construction_reminder_scan_checkpoint(id,cursor,revision) VALUES ('central',NULL,0) ON CONFLICT(id) DO NOTHING;
