-- Candidate only: reconcile existing AI Studio/Builder storage before applying.
CREATE TABLE IF NOT EXISTS intelligence_bank (
 id TEXT PRIMARY KEY,
 created_by TEXT NOT NULL,
 reviewer TEXT,
 review_evidence TEXT,
 reviewed_at INTEGER,
 bank TEXT NOT NULL CHECK(bank IN ('knowledge','questions','code','templates','prompts','languages','graphics','voice','formulas','workflows','intelligence','verification')),
 lookup_key TEXT NOT NULL,
 version TEXT NOT NULL,
 language TEXT NOT NULL,
 tenant_id TEXT,
 visibility TEXT NOT NULL CHECK(visibility IN ('tenant','shared')),
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','validated','retired')),
 license_approved INTEGER NOT NULL DEFAULT 0 CHECK(license_approved IN (0,1)),
 provenance TEXT NOT NULL,
 review_until INTEGER NOT NULL,
 value_json TEXT NOT NULL CHECK(json_valid(value_json)),
 CHECK((tenant_id IS NULL AND visibility='shared') OR (tenant_id IS NOT NULL AND visibility='tenant')),
 CHECK(status!='validated' OR (license_approved=1 AND length(trim(provenance))>0))
);
CREATE UNIQUE INDEX IF NOT EXISTS intelligence_bank_tenant_key ON intelligence_bank(tenant_id,bank,lookup_key,version,language) WHERE tenant_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS intelligence_bank_shared_key ON intelligence_bank(bank,lookup_key,version,language) WHERE tenant_id IS NULL;
