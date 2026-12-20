# DUIS direct GitHub-to-Cloudflare delivery standard
Owner-directed, 2026-12-20. Extends DUIS and DPAS across both DomisLink GitHub accounts, all current and future services. GitHub-first source and build; Cloudflare infrastructure and hosted acceptance. No routine ZIP handoff to agents.

## Responsibility and delivery
- Application agent: inspect existing head, reuse code, maintain lockfiles, run security and functional tests, commit on isolated construction branch, use GitHub Actions to upload a verified candidate.
- Cloudflare agent: inspect authorized infrastructure and return precise staging binding/permission/route contracts; reconcile existing resources; verify candidate deployment and hosted acceptance. No GitHub credential or source archive required.
- Owner: approve resource creation, migration, production promotion, public release and spending separately. No new databases or legacy retirement through this standard.
- Central Registry: inventory canonical repositories, lifecycle, target/account, bindings, owner, pipeline ref, validation run, uploaded version, deployed version, acceptance and rollback, with verified/pending distinction. Never store tokens or customer data.

## Version 1 executable lane (npm Worker)
Use the public reusable workflow .github/workflows/cloudflare-worker-candidate.yml by immutable commit SHA in trusted callers. It checks out the caller repository, runs npm ci, tests, optional build, and credential-free Wrangler dry run. It supports only a root package-lock.json/local Wrangler and explicit flat wrangler.staging.json. Other stacks retain existing pipelines and adopt equivalent independently reviewed adapters; do not force an AWS/Express or Pages app into a Worker without parity. Shared libraries run CI and are consumed at a pinned ref, not deployed as standalone Workers.
Manual dispatch plus upload=true is required to upload. Configure caller GitHub environment cloudflare-staging with protected deployment branches and reviewer gate where available; if enforcement is unavailable, hold upload pending separate authorized operator review. Set environment-scoped DOMISLINK_STAGING_UPLOAD_ENABLED=true only after that review, DOMISLINK_STAGING_WORKER to the existing isolated script, CLOUDFLARE_ACCOUNT_ID to its account, DOMISLINK_STAGING_CONFIG_SHA256 to the exact reviewed config hash. Store CLOUDFLARE_API_TOKEN as environment secret, scoped to the individual staging Worker where supported, otherwise do not use a broad production-capable token without an independently approved isolation control. No inherited secrets. Never place tokens in source or chat.
The workflow expects ENVIRONMENT=staging, workers_dev=false, preview_urls=false and a domislink-*-staging script. Exact config approval, live Worker settings/subdomain checks, existing D1/R2/KV binding matching, disallowed routes/triggers/migrations, no arbitrary config path, no active traffic changes. Existing binding mismatches fail closed. Unsupported bindings and resource types remain manual reconciliation lanes. Secrets/config changes and API permissions require separately approved review; do not assume that a version upload creates isolated storage. Disable automatic Cloudflare Git deployment triggers for construction branches where relevant after authorized audit, not globally.
A caller example (replace COMMIT_SHA with the reviewed immutable workflow commit):
```yaml
name: Private staging candidate
on:
  workflow_dispatch:
    inputs:
      upload:
        type: boolean
        default: false
jobs:
  candidate:
    permissions:
      contents: read
    uses: amaechiu-del/domislink-services-registry/.github/workflows/cloudflare-worker-candidate.yml@COMMIT_SHA
    with:
      upload: ${{ inputs.upload }}
```
Run in a reviewed branch with the required staging config and lockfile. Do not create a new Worker or add D1/R2 bindings via this workflow. Candidate upload is not deployment: capture version ID, check baseline deployment unchanged, confirm routes/access separately, then activate only that version on isolated staging via authorized operator approval. Verify application homepage/API, real SSO/OneLink/tenant denial, storage, PWA/offline where relevant, security, logs, version and rollback. Production promotion is a separate authorized workflow using exact accepted candidate and reviewed production config; storage rollback is separate. No automatic publication.

## Rollout
1. DEIS shared library: existing CI and browser acceptance; no standalone deployment.
2. High School: existing isolated staging Worker/KV; recover Worker adapter and reviewed lock/config first. No new D1.
3. Aviation Academy: existing legacy source needs Cloudflare runtime parity and canonical repository decision; new Worker/domain require owner approval.
4. Business, Pay, Store, SSO, OneLink, Church, FlightSim and others: inventory and reuse existing safe CI, preview targets and resource bindings; adopt gated workflow only after compatibility checks. Pages needs dedicated adapter. No blanket deploy.
5. Record GitHub head, build/test run, candidate version, active version, authorized resource changes, acceptance and rollback before calling an app adopted.

Reference: https://developers.cloudflare.com/workers/versions-and-deployments/ ; https://developers.cloudflare.com/workers/wrangler/commands/workers/ ; https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows

## Version 1.1 — Infrastructure-to-construction contract and hosted acceptance (2026-12-20)
Owner-directed incorporation of the Cloudflare education infrastructure report. Generalize its verified controls to every DomisLink application, not its application-specific resource IDs. The agent's report is evidence of read-only inspection, not of live integration. Authoritative project-specific contracts remain in the application repository; for education see [DEIS Cloudflare staging reconciliation](https://github.com/amaechiu-del/pwa-central/blob/1acabcce39df08c411cc15640dedf88cfb5b87c5/docs/DEIS_CLOUDFLARE_STAGING_RECONCILIATION.md).

### Roles, credentials and isolated resources
- Construction agent owns source, exact commit pin, dependency graph, tests, build, dry run and direct GitHub Actions version upload. Infrastructure agent owns read-only inventory, preflight contract, approved infrastructure changes and hosted evidence. Do not require the infrastructure agent to read GitHub source or receive binaries; pass exact reviewed interface/configuration contracts and run/version evidence instead.
- Prefer Individual Workers Editor scoped to the selected existing staging Worker for routine CI. A new Worker requires a separate product-level Admin bootstrap action by the owner or specifically authorized operator. Do not put that Admin credential in CI. Add direct resource read permissions only for a separately justified inventory/query; binding an existing resource does not automatically require direct storage credentials. Never expose credentials in a handoff.
- Require a canonical repository, source ref/SHA, Worker name, account/zone, approved binding names/types/resource identifiers, expected environment variables (names, not secrets), route/custom-domain intent, Access policy, existing deployment and rollback target. Missing information remains pending. Compare deployed configuration with repository configuration; do not copy bindings from unrelated applications or production databases. Do not infer a resource is required from its absence in inventory.
- For a dedicated Worker origin prefer a reviewed Custom Domain; use routes only when intentional path routing and ownership are established. Protect private staging before activation; do not use public workers.dev or version URLs to bypass Access. Neither a hostname nor Access app may be created without applicable approval. If no authorized target exists, continue local CI; do not create a substitute.
- Treat client registration, Access policy changes, route/domain attachment, provisioning, secrets, migrations, traffic promotion and production release as distinct authorization gates. No automatic production change, no new database or storage authorization, and no implied permission from source review or release readiness.

### Identity compatibility
- Verify actual source callback implementation, registered exact redirect URI, live issuer discovery/JWKS, audience, scopes, token type/purpose, expiration, PKCE/state/nonce, session semantics and server-side tenant membership before registering a new client or claiming successful integration. A registration row, DNS resolution, ID token or a successful login is not authorization evidence.
- Support the issuer's actual opaque or JWT access-token contract using approved server-side validation. Never use an ID token as API authorization, fabricate a tenant claim, grant registry administrator roles to application users, or bypass tenant membership when a migration is held. Verify cross-tenant denial, revoked/invalid identity and unauthenticated denial. Preserve identity/application separation.
- The recovered SSO source uses REGISTRY_OIDC_CLIENT_ID to select the consumer eligible for Central Services Registry API tokens and REGISTRY_ACCESS_GRANTS as an explicit subject-to-reader/admin map. An unset or invalid grant must not grant registry privileges; neither setting is a generic academy tenant mechanism. No guessed registry self-callback. Verify deployed behavior before activating any new integration. Keep production SSO unchanged while staging is reconciled.

### Seven mandatory post-upload checks
Record each as pass/fail/pending/not-applicable with evidence and a reason for not-applicable. Never equate candidate upload with activation or hosted acceptance.
1. Version: read the candidate ID and source SHA, compare active traffic before/after upload, and preserve rollback version.
2. Bindings: compare exact names, types and authorized resource identifiers; flag unexpected or changed D1/R2/KV/service/secret bindings without revealing secret values.
3. Exposure: check disabled workers.dev and preview URLs, no new public bypass, approved route/custom-domain mapping and certificate.
4. Access: confirm the approved policy is effective; test unauthenticated denial and authorized access separately; health/readiness semantics must not hide missing bindings.
5. Functional: exercise the actual application, API, authenticated identity/tenant denial and relevant data/sync/PWA flows on the authorized isolated staging version. Distinguish process liveness from readiness.
6. Observability: inspect invocation/error analytics and sanitized logs; record unavailable telemetry as pending rather than success.
7. Release disposition: record exact candidate/active version, acceptance outcome, outstanding blockers and rollback target; obtain separate traffic activation or production approval. No production promotion on a successful upload alone.

The state machine is inventory -> contract reviewed -> validated -> candidate uploaded (inactive) -> separately authorized staging activation -> hosted acceptance -> separately authorized production promotion -> production verification; failed or missing gates remain blocked. Shared libraries stop at validated and are consumed by pinned references. Record adopted controls and exceptions in docs/direct-cloudflare-adoption.json. The standard describes requirements; project workflows and live acceptance must prove implementation.

References: https://developers.cloudflare.com/workers/authorization/workers/ ; https://developers.cloudflare.com/workers/authorization/ ; https://developers.cloudflare.com/workers/versions-and-deployments/ ; https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow .

## Executable evidence manifest gate (2026-12-20)
Run `python3 scripts/validate-delivery-evidence.py evidence.json` from the central repository against an offline evidence manifest prior to any release decision. Required keys: repository, exact sourceSha, lane (worker or shared-library), state. Progressively require contractRef, ciRunRef, stagingTarget, candidateVersion, uploadRunRef, activeBeforeUpload/activeAfterUpload, approvals (named approval references), checks (status/evidenceRef/reason per seven checks), activeStagingVersion and productionEvidenceRef. Worker candidate upload must initially leave existing traffic unchanged. For hosted acceptance all seven gates must pass; document non-applicable subflows inside each referenced check's evidence, not as a bypass of a complete gate. Shared libraries stop at validated. Pages and other adapters require separate reviewed equivalent contracts. This validator verifies structure only, never verifies the authority or truth of an approval, executes a deployment or certifies live acceptance. Do not embed credentials/logs/customer data in evidence manifests. The existing CI runs regression tests for both the candidate guard and the evidence manifest gate.
