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
