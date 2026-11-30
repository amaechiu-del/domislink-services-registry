-- Capability assignments are curated from the existing integration manifest.
CREATE TABLE IF NOT EXISTS service_capabilities (
  service_id TEXT NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  capability_id TEXT NOT NULL,
  PRIMARY KEY (service_id, capability_id)
);
CREATE INDEX IF NOT EXISTS idx_service_capabilities_discovery
  ON service_capabilities(capability_id, service_id);
