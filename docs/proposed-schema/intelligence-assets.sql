-- Candidate only. No migration or bucket provisioning authorized.
CREATE TABLE IF NOT EXISTS intelligence_asset (
 asset_id TEXT PRIMARY KEY,
 tenant_id TEXT NOT NULL,
 created_by TEXT NOT NULL,
 sha256 TEXT NOT NULL CHECK(length(sha256)=64),
 content_type TEXT NOT NULL,
 size_bytes INTEGER NOT NULL CHECK(size_bytes BETWEEN 1 AND 20971520),
 provenance TEXT NOT NULL CHECK(length(trim(provenance))>0),
 license TEXT NOT NULL CHECK(length(trim(license))>0),
 license_approved INTEGER NOT NULL DEFAULT 0 CHECK(license_approved IN (0,1)),
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','validated','retired')),
 created_at INTEGER NOT NULL,
 CHECK(status!='validated' OR license_approved=1)
);
CREATE INDEX IF NOT EXISTS intelligence_asset_hash ON intelligence_asset(tenant_id,sha256);
