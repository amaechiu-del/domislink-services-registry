# Central Services Registry API

Independent Cloudflare Worker + D1 service in its **own GitHub repository**. This is **not** the OneLink OIDC client registry and **not** a new SSO provider. OneLink hosts the administrator interface and consumes this API only after existing SSO authorization is verified.

## Routes
- `GET /health`: unauthenticated process liveness, not database or provider health.
- `GET /ready`: read-only D1 readiness. Returns 200 when the Registry tables are available and 503 when the binding or schema is unavailable.
- `GET /v1/services`: authenticated service inventory. Use `q` to search IDs, names and repositories. Combine it with exact `category`, `lifecycle` and `environment` filters. Set `limit` from 1 to 250 (default 250), then pass the returned `nextCursor` as `cursor` with the same filters. A null cursor marks the final page.
- `GET /v1/services/:id`: authenticated service metadata, direct dependencies and the latest recorded health status and timestamp. Health is null until an observation exists.
- `POST /v1/services`: authenticated admin creation, audited.
- `GET /v1/approvals`: authenticated admin list.
- `POST /v1/approvals`: authenticated admin approval *request*, not grant; creates `requested` state only.

## Existing SSO contract
Verify JWT against the **existing** `https://sso.domislink.com` issuer and its published JWKS. Expected audience `domislink-central-services-registry`; reader scope `services:read`; admin requires `roles` array containing `domislink:services:admin` **and** `services:write` scope. These claims are proposed integration contracts and must be confirmed against the actual issuer before production deployment. No fallback shared admin token, no password store, no token issuance. Restrict CORS at the gateway; this Worker does not enable cross-origin browser access by default.

## Verify the Worker and D1 locally

Use Node.js 22 or later from the repository root.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run check:bundle
npm run db:migrate:local
npm run dev
```

Open the printed localhost URL with `/health` and `/ready`. Both return 200 after the local migration. Requests to `/v1/services` require a Registry-scoped token. The development command uses the isolated `registry-local-fixture` database, and the bundle check builds the declared Worker without uploading it.

## Cloudflare activation

The intended Worker is `domislink-central-services-registry`. Its `DB` binding targets `domislink-central-services-db`. The committed UUID remains a placeholder.

Check the approved Cloudflare account for these exact resources and current free-tier capacity before provisioning. Reuse an existing database only after confirming its UUID and ownership. Verify the live SSO audience, scope, and role contract, then record backup and rollback evidence before requesting approval to apply remote migrations or deploy. Use the separate staging configuration for staging acceptance.

## Next security and product work
Implement SSO integration acceptance tests; approval decision/revocation with separation of duties; explicit health probe allowlist and scheduler; rate limiting; robust input limits, per-tenant authorization if introduced; CSRF protection for any future cookie-authenticated frontend; D1 database integration tests; production observability. Do not expose this API publicly for administration until these controls are verified.

**Verification:** Use the local commands above to exercise the D1 schema and signed-token boundaries. Live token verification and Cloudflare activation are pending.

The registry owns service metadata and dependency records. DomisLink Control Centre can consume these authenticated API routes for its operational views. DomisLink.com remains the public headquarters.
