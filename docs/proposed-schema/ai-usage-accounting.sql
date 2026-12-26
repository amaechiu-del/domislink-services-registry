-- Candidate only; no migration or provider activation authorized.
CREATE TABLE IF NOT EXISTS ai_usage_operation (
 app_id TEXT NOT NULL,
 operation_id TEXT NOT NULL,
 started_at INTEGER NOT NULL,
 finished_at INTEGER,
 status TEXT NOT NULL DEFAULT 'started' CHECK(status IN ('started','success','unavailable','accounting-failure')),
 PRIMARY KEY(app_id,operation_id)
);
CREATE TABLE IF NOT EXISTS ai_usage_attempt (
 app_id TEXT NOT NULL,
 operation_id TEXT NOT NULL,
 provider_id TEXT NOT NULL,
 provider_kind TEXT NOT NULL CHECK(provider_kind IN ('validated-banks','deterministic-rules','local-browser-inference','verified-free-tier')),
 authorized_cost_micros INTEGER NOT NULL DEFAULT 0 CHECK(authorized_cost_micros=0),
 started_at INTEGER NOT NULL,
 finished_at INTEGER,
 status TEXT NOT NULL DEFAULT 'started' CHECK(status IN ('started','success','unavailable','failed','quota-denied')),
 quota_reserved INTEGER CHECK(quota_reserved IN (0,1)),
 PRIMARY KEY(app_id,operation_id,provider_id),
 FOREIGN KEY(app_id,operation_id) REFERENCES ai_usage_operation(app_id,operation_id)
);
CREATE INDEX IF NOT EXISTS ai_usage_attempt_app_time ON ai_usage_attempt(app_id,started_at);
