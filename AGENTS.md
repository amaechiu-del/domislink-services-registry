# DomisLink agent instructions

Owner-approved DUIS v1.0.0, effective 2026-12-18.

Canonical directive (pinned): https://github.com/amaechiu-del/domislink-services-registry/blob/d5491ae9b4a6d149dd24142b5848aed4909ef8e9/docs/DUIS_MASTER_DIRECTIVE.md

DUIS is the primary internal standard, never the exclusive source of truth. Consult applicable official sources and verified evidence. Inspect current repository and infrastructure before construction; reuse shared services and assets, avoid duplication, preserve tenant isolation and production. Do not provision unauthorized resources or migrate/decommission without verified parity and applicable approval. Execute independent testable batches; record commits, tests, deployments and blockers. Existing project-specific requirements remain applicable; reconcile conflicts explicitly.

## Repository responsibility
DUIS: central governance record, service inventory and adoption tracking; do not alter SSO or approval boundaries.

This adoption records governance, not functional integration or deployment acceptance.

## Direct deployment standard (owner directive 2026-12-20)
Follow `docs/DUIS_DIRECT_CLOUDFLARE_DELIVERY.md` and record adoption in `docs/direct-cloudflare-adoption.json`. GitHub Actions delivers reviewed candidates directly to authorized Cloudflare staging; no routine ZIP handoffs, new resources or automatic production promotion.

Apply the infrastructure-to-construction contract and seven post-upload acceptance checks in the direct-delivery standard. Separate CI Worker Editor access from owner-approved bootstrap, validate exact identity contracts and tenant authorization, and never infer approval or hosted acceptance from an upload. Keep product-specific details in their source repositories and evidence in the adoption register.

## Central engineering extension (26 December 2026)
Apply the pinned [Central Engineering Foundation](https://github.com/amaechiu-del/domislink-services-registry/blob/aacee04447cda11a7187b26c9ddf3dacb2197ca0/docs/DOMISLINK-CENTRAL-ENGINEERING-FOUNDATION.md) and `docs/central-engineering-policy.json` alongside DUIS. Default external AI budget USD 0; reuse validated banks, deterministic engines, local inference and authorized free tiers before explicitly approved paid access. Every application and digital building must record adoption, actual build evidence, outstanding work, blockers, next actions and reminder status. Preserve existing production, tenant boundaries and private Pay. Policy documentation does not establish runtime enforcement or deployment acceptance.
