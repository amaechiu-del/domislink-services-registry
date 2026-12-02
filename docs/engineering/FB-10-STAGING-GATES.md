# FB-10 staging approval gates

Status: BLOCKED; review only. This document does not authorize deployment.
Registry is discovery only, not feedback persistence.

Observed candidate configuration blob: ca64fb7fcdf5256bbf7e0853cd1a3f5c428c0b74.
Worker: domislink-central-services-registry.
D1 ID: REPLACE_WITH_REAL_D1_DATABASE_ID (invalid placeholder).
Actual Cloudflare inventory and free-tier capacity: unverified.

| Batch | Required evidence | Status |
|---|---|---|
| FB-10A | Owner-approved migration manifest and local D1 execution | Pending |
| FB-10B | Backup and restore rehearsal | Pending |
| FB-10C | Recovery and rollback tests | Pending |
| FB-10D | Concurrent idempotency and conflicting payload tests | Pending |
| FB-10E | Missing, forged, expired, wrong audience/issuer token rejection | Pending |
| FB-10F | Cross-tenant read/write rejection | Pending |
| FB-10G | Rate-limit and retry behavior | Pending |
| FB-10H | Authorized Registry capability discovery | Pending |
| FB-10I | Authenticated inventory, exact resource IDs and free-tier capacity | Blocked |
| FB-10J | Guarded dry-run, HTTP acceptance and exact-commit CI | Pending |

## Existing source evidence
Prior source assertions: 16/16; not HTTP or browser tests.
- AvSafety: 524893553ce631f8493a1e3824f06762ac75286d
- summit: a1a1dc2157f8c30e347d5d40c916dca449b356e3
- summit2026: 2614242989030886aca902ba88b0f6415ac8cf10
- SUMMMIT-LAST: c77d9cddeea7825ef0719d4b3c090f761a8d3064

## Rollback plan (not rehearsed)
Stop candidate promotion; preserve current production version and bindings.
Before any separately authorized staging migration, capture a verified recovery point and rehearse restore locally. If acceptance fails, disable the candidate capability and restore the approved staging version and data using the verified recovery procedure. Do not restore production or perform remote writes without approval.

No provisioning, remote migrations, deployment or merge authorized.
