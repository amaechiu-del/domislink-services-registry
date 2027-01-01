# Central Services Registry API

Independent Cloudflare Worker + D1 service in its **own GitHub repository**. This is **not** the OneLink OIDC client registry and **not** a new SSO provider. OneLink hosts the administrator interface and consumes this API only after existing SSO authorization is verified.

## Routes
- `GET /health`: unauthenticated process liveness, not database or provider health.
- `GET /v1/capabilities` returns version 1 of the authenticated shared integration capability catalog. A capability definition describes integration policy. Its appearance does not indicate a service is provisioned or verified.
- `GET /v1/services`: authenticated service inventory. Use `q` to search IDs, names and repositories. Combine it with exact `category`, `lifecycle`, `environment` and `capability` filters. Set `limit` from 1 to 250 (default 250), then pass the returned `nextCursor` as `cursor` with the same filters. A null cursor marks the final page.
- `GET /v1/services/:id`: authenticated service metadata, direct dependencies and the latest recorded health status and timestamp. Health is null until an observation exists.
- `POST /v1/services`: authenticated admin creation, audited.
- `GET /v1/approvals`: authenticated admin list.
- `POST /v1/approvals`: authenticated admin approval *request*, not grant; creates `requested` state only.

Capability IDs come from the Universal Integration SDK. Migration `0002_service_capabilities.sql` adds the catalog’s per-service links. Capability filtering reads existing assignments; an unassigned capability returns an empty list. Catalog reads never write service, assignment, approval, or audit records.

## Existing SSO contract — private service integration
The Central SSO candidate currently issues opaque browser user access tokens and separate
RS256 machine grants. Ordinary sign-in, an ID token, email verification, or a caller's claim
is **not** authority to read or administrate the Registry. The Registry never forwards
opaque browser credentials to SSO. It verifies signed JWTs using the exact existing issuer
and its `/oauth/jwks` endpoint. The audience is exactly `domislink-central-services-registry`.
Production accepts only the Central production issuer; an explicitly isolated staging
environment uses its reviewed staging issuer (never production credentials/records).

The current Central SSO machine grant contract uses `client_credentials`, explicit
`token_use: service`, `client_id`, `service:` subject, exact audience/scope,
RS256 and a 300-second lifetime. The Registry read path accepts **only**
`services:read`, an enabled server-side mapping, exact configured client/subject,
and the approved service IDs. It denies every mutation and approval request.
The read responses are metadata only: IDs, names, category, lifecycle, environment,
timestamp, allowed dependencies and recorded health status. They do not include
repository, owner, private URL or health observation detail, and query/cursor
filters cannot infer excluded records. The capability catalogue is policy metadata,
not proof of provisioning. Do not send Registry tokens or these private API responses
to public OneLink/browser discovery; existing server-owned routes remain separate.

Both runtime authorization contracts default disabled:
- `REGISTRY_SERVICE_READ_ENABLED=true` only after authoritative existing Central SSO
  principal/grant review and isolated end-to-end acceptance.
- `REGISTRY_SERVICE_READ_CLIENTS_JSON` is a reviewed **server-only** list of existing
  approved mappings of the shape
  `[{"clientId":"reviewed-client-id","subject":"service:reviewed-subject","allowedServices":["reviewed-service-id"]}]`.
  These are placeholders, not registrations. Each client has at most 60 approved service
  IDs, no duplicates or wildcards. Never place client secrets here, in Git, or in browser code.
- `REGISTRY_LEGACY_OPERATOR_ENABLED=true` only if the older Registry-specific,
  900-second signed operator issuance contract is independently verified against the
  existing SSO. Ordinary OIDC user tokens have no Registry scope or administrator role.
  This legacy contract requires explicit `services:read` or both
  `domislink:services:admin` role and `services:write` scope, exact issuer/audience
  and issued/not-before/expiry/JTI claims. Service tokens can never become operators.

No shared admin secret, fallback identity provider, public registry listing, or live client
registration has been introduced. A machine grant remains usable for at most five minutes;
removing a local mapping disables it immediately at Registry authorization. Central client
disablement stops future token issuance, but already minted credentials remain valid until
their expiry unless the Registry removes the mapping. Runtime authentication and local
fixture tests do not prove the production issuer is already issuing Registry grants.

## Existing-resource provisioning gate (not performed)
Confirm the actual existing Worker, account, D1 database UUID and migration ledger,
private route and authoritative Central SSO issuer/client grants before any version upload.
The checked-in Wrangler database ID is a placeholder; do not deploy it or create a duplicate
D1. Use `npm ci` and `npm test` with isolated local fixtures, then reconcile the existing
staging resource bindings before an authorized candidate upload. No live database migration,
configuration, token creation or deployment has been performed.

## Next security and product work
Implement SSO integration acceptance tests; approval decision/revocation with separation of duties; explicit health probe allowlist and scheduler; rate limiting; robust input limits, per-tenant authorization if introduced; CSRF protection for any future cookie-authenticated frontend; D1 database integration tests; production observability. Do not expose this API publicly for administration until these controls are verified.

**Verification:** Run the local suite with Node.js 24 and `npm test`. Live token verification and Cloudflare provisioning are pending.

The registry owns service metadata and dependency records. DomisLink Control Centre can consume these authenticated API routes for its operational views. DomisLink.com remains the public headquarters.
