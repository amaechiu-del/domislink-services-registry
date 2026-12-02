# FB-12 user feedback tracking contract (proposed, review only)
Registry documents discovery only; no feedback storage or notification dispatch here.
All routes below are proposed for the authoritative feedback runtime, not Registry routes.

| Batch | Contract | Acceptance |
|---|---|---|
| FB-12A | GET /v1/feedback/mine | Subject and tenant derived from verified identity; cursor pagination |
| FB-12B | GET /v1/feedback/:id | Owner or authorized tenant reviewer only |
| FB-12C | GET /v1/feedback/:id/responses | Public-to-reporter responses only; internal notes excluded |
| FB-12D | GET /v1/suggestions | Moderated, explicitly published, redacted tenant-visible suggestions only |
| FB-12E | PUT /v1/suggestions/:id/vote | Unique subject/tenant/suggestion; idempotent |
| FB-12F | PUT /v1/suggestions/:id/follow | Explicit opt-in; DELETE unsubscribes |
| FB-12G | Resolution event | Durable outbox in same transaction as status update |
| FB-12H | Notification adapter | Existing email, WhatsApp, Telegram, Web Push; consent per channel; no paid fallback |
| FB-12I | POST /v1/feedback/:id/resolution-response | Owner only; confirmed or still unresolved; version check and audit |
| FB-12J | Integrated acceptance | HTTP, D1, tenant, consent, retry, moderation and exact-commit CI |

Never trust tenant or subject supplied in request body. Public publication requires moderator authorization and redaction. Notification payloads contain minimal metadata and authenticated links, not private feedback text. Recheck consent before dispatch; deduplicate by event, recipient and channel. Provider acceptance is not delivery confirmation. No automatic engineering actions or production changes.

Dependencies: accepted FB-04–06 runtime, FB-07 moderation and status workflow, existing notification transport verification. No implementation, runtime tests or CI acceptance claimed by this document. No new database, resources, remote migrations or deployment authorized.
