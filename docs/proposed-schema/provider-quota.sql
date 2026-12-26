-- Candidate schema only; reconcile deployment ownership before migration.
CREATE TABLE IF NOT EXISTS provider_quota (
 provider_id TEXT PRIMARY KEY,
 enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)),
 billing_disabled INTEGER NOT NULL DEFAULT 0 CHECK(billing_disabled IN (0,1)),
 external_cost_micros INTEGER NOT NULL CHECK(external_cost_micros>=0),
 verified_until INTEGER NOT NULL,
 window_start INTEGER NOT NULL,
 window_end INTEGER NOT NULL CHECK(window_end>window_start),
 remaining_requests INTEGER NOT NULL CHECK(remaining_requests>=0)
);
