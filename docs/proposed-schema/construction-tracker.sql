-- Candidate only; no deployment or migration authorized by this file.
CREATE TABLE IF NOT EXISTS construction_item (
 id TEXT PRIMARY KEY,
 app_id TEXT NOT NULL,
 batch_id TEXT NOT NULL,
 title TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('planned','building','committed','testing','failed','blocked','verified','preview deployed','production deployed','completed')),
 updated_at INTEGER NOT NULL,
 UNIQUE(app_id,batch_id)
);
CREATE TABLE IF NOT EXISTS construction_evidence (
 id TEXT PRIMARY KEY,
 item_id TEXT NOT NULL REFERENCES construction_item(id),
 kind TEXT NOT NULL CHECK(kind IN ('commit','test','preview','production','review')),
 source_ref TEXT NOT NULL,
 observed_at INTEGER NOT NULL,
 UNIQUE(item_id,kind,source_ref)
);
CREATE INDEX IF NOT EXISTS construction_item_status ON construction_item(status,updated_at);
