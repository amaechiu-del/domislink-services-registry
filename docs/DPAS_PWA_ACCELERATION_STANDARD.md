# DPAS — DomisLink PWA Acceleration Standard
Version 1.0.0; 2026-12-18. Proposed technical baseline under owner-approved DUIS. Canonical parent: docs/DUIS_MASTER_DIRECTIVE.md. Applies to all suitable current/future apps across both GitHub accounts; preserve independent origins, tenants and production.

## Factory and reuse
Inventory existing manifests, workers, packages, frameworks, routes, CI, deployment triggers and reusable assets before changes. Adopt existing compatible implementations rather than rewrite. Build versioned framework-neutral contracts and adapters for static HTML, Vite/React and other existing stacks. Shared packages: design tokens/UI, manifest/icon generator, service-worker policy, offline storage/sync, SSO/API client, telemetry, test fixtures, deployment templates. Distribute pinned versions via existing GitHub mechanisms; no new paid registry or infrastructure. AI Studio generates validated app specs, scaffolds, tests and diffs; deterministic templates and human review gate output. Use reusable CI workflows, lockfiles, dependency caches keyed by lockfile, affected-project checks, parallel test shards, build once/promote same artifact where supported. Avoid simultaneous edits to shared files; integration owner resolves conflicts. Keep independent local validation if CI unavailable.

## Installability and origin isolation
HTTPS; valid manifest with stable id, name, short_name, start_url, scope, display, theme/background colors, 192/512 icons and maskable variants; validate actual URLs, MIME and icon dimensions. Root or deliberate subpath service-worker scope; no cross-subdomain control. OneLink discovers installed apps; each origin maintains its own installation and cache. Feature-detect install prompt, push, background sync and storage; provide manual iOS installation and foreground sync fallback. Core online experience must work before service-worker activation and without optional APIs.

## Offline and safety
Precache minimal versioned shell; immutable hashed assets cache-first; public content stale-while-revalidate only where staleness acceptable; navigation network-first with offline fallback. Never cache auth callbacks, tokens, private API responses, payment or admin routes by default. Explicit approved offline data in IndexedDB partitioned by account/tenant, with retention, quota, logout cleanup and shared-device controls; do not promise durable storage. Queue only approved nonfinancial writes with idempotency keys, retry/backoff, conflict resolution and visible pending state; never mark payment or exam submission confirmed before server acknowledgement. Signed/versioned course packs with integrity hashes and source/approval metadata; optional media downloads, resumable transfer where supported. No offline authorization bypass. Central SSO authorization code + PKCE via existing approved client contracts; server-side session and authorization, no secrets in bundles. CSP, CSRF, least privilege and tenant isolation tests.

## Cloudflare release
Reuse existing Workers/Pages, D1/R2/KV bindings; no unauthorized provisioning. Static assets served from existing edge deployment; API routes must not fall through to SPA HTML. Validate homepage, manifest, service worker, icons, deep links, API and auth callback separately; detect challenge pages, wrong MIME, redirect loops and stale assets. Do not globally disable WAF. Inspect Git-triggered deployment behavior before application commits; use isolated preview and approval gates. Upload versions without promotion where supported; account for HTML/asset version skew, retain compatible assets and APIs, test service-worker upgrade with open tabs and offline clients. Roll back code and plan separate data recovery; Worker version rollback does not restore storage. No production changes without applicable approval.

## Acceptance and metrics
Local unit/schema/security tests, build, hosted browser tests (Chromium, WebKit, Firefox where supported), real Android/iOS install and update checks, offline reload, reconnect, quota failure, logout, tenant switch, duplicate sync, deep links and rollback. Playwright service-worker introspection is Chromium-specific; emulation is not real-device certification. Proposed performance targets: p75 LCP <=2.5s, INP <=200ms, CLS <=0.1; measure on representative low-end devices and networks; baseline build duration, lead time, cache hit rate, bundle size, install success, offline task success, deployment failure and recovery time before setting improvement targets. Accessibility WCAG 2.2 AA target; keyboard, screen reader, contrast and reduced motion checks. Record evidence per app, commit, version, environment and date; distinguish documentation adoption from functional acceptance.

## Parallel batches
DPAS-01 inventory and baseline; 02 shared contracts; 03 shell/UI; 04 manifest/icons; 05 service worker; 06 offline storage/sync; 07 SSO/API adapters; 08 AI Studio generator; 09 reusable CI; 10 Cloudflare preview/release; 11 browser/device acceptance; 12 education course packs; 13 commerce/business offline-safe workflows; 14 OneLink discovery; 15 security/performance; 16 pilot rollout; 17 ecosystem adoption register; 18 continuous optimization. Pilot existing StudyDeck/high school and one business app after inventory; no blanket rollout. Track dependencies and blockers; continue independent work.

## External references checked 2026-12-18
- https://web.dev/learn/pwa/welcome
- https://web.dev/learn/pwa/workbox/
- https://web.dev/learn/pwa/caching
- https://web.dev/learn/pwa/service-workers
- https://developers.cloudflare.com/workers/static-assets/
- https://developers.cloudflare.com/workers/versions-and-deployments/
- https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/
- https://developers.cloudflare.com/workers/versions-and-deployments/gradual-deployments/
- https://playwright.dev/docs/intro
- https://playwright.dev/docs/service-workers

Status: research-informed central documentation only; no measured acceleration, implementation, test pass or deployment claimed.
