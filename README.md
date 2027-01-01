# Central Services Registry API

Independent Cloudflare Worker + D1 service in its own GitHub repository. This is not the OneLink OIDC client registry and not a new SSO provider. OneLink hosts the administrator interface and consumes this API only after existing SSO authorization is verified.

## Routes
- `GET /health`: unauthenticated process liveness, not database or provider health.
- `GET /v1/services`: authenticated service inventory, `services:read` scope or administrator role + write scope.
- `GET /v1/services/:id`: authenticated service metadata.
- `POST /v1/services`: authenticated admin creation, audited.
- `GET /v1/approvals`: authenticated admin list.
- `POST /v1/approvals`: authenticated admin approval request, not grant; creates `requested` state only.

## Universal integration SDK
The dependency-free SDK under `sdk/` generates reviewed app manifests for OneLink, PWA, Registry, Branding, Audit, Deployment, DomisLink Pay, AdStudio and Global Language Centre. Bootstrap supports new and existing local app checkouts in dry-run mode and never overwrites existing integration/runtime files. Locale utilities negotiate BCP 47 language preferences, use app-owned message bundles, set text direction and format supported ISO currencies. Bootstrap copies the shared language/currency adoption runtime and profile-backed preference controller into each app checkout. The app binds its existing profile read/write functions through the generated `connectPreferenceStore(...)` helper.

AdStudio owns campaign creation, review, delivery and reporting. DomisLink Pay owns payment intents and provider adapters, with Paystack as the first provider path. App integration files start unverified; generation is not live activation. See `docs/universal-integration-sdk.md` and `docs/application-bootstrapper.md`.

## Global revenue and user experience
Read [the global revenue and user experience model](docs/global-revenue-and-user-experience.md) for timed usage access, optional plans and credits, cross-app self-service advertising, global payment routing, multilingual experience, reporting and acceptance gates. The [first-wave language plan](docs/language-rollout-plan.json) records English, French, Spanish, German, Latin, Russian, Greek, Turkish, Hindi, Swahili and Arabic as targets; targets do not count as app translation coverage. Standard language packs, selection and updates are free for all users and never subscription-gated.

## Existing SSO contract
Verify JWT against the existing `https://sso.domislink.com` issuer and its published JWKS. Expected audience `domislink-central-services-registry`; reader scope `services:read`; admin requires `roles` array containing `domislink:services:admin` and `services:write` scope. These claims are proposed integration contracts and must be confirmed against the actual issuer before production deployment. No fallback shared admin token, password store, or token issuance. Restrict CORS at the gateway; this Worker does not enable cross-origin browser access by default.

## Provisioning
1. Create Cloudflare D1 database `domislink-central-services-db`.
2. Replace placeholder `database_id` in `wrangler.jsonc` with the actual UUID.
3. Run `npm test` and deploy only after contract verification and applicable approval.
4. Use service-specific audiences and minimum SSO scopes; restrict operator permissions and audit events.

**Status:** The API and SDK source are maintained here. Live registration, database provisioning, locale service hosting, Pay activation and cross-app hosted acceptance remain separately verified work.

Locale bundle completeness is checked with `sdk/locale-bundles.mjs` and `scripts/audit-locale-bundles.mjs`. A language is supported only when all default messages have matching translations/placeholders and the locale has passed review.

DomisLink prefers free/open translation resources and no-cost AI provider tiers when quality, licensing, privacy terms and limits allow. AI free-tier limits use disclosed reset windows; paid usage is optional and must not disable unrelated app services.

The free AI fallback pool routes tasks over up to ten approved free engines and stops safely when eligible capacity is exhausted. See [the AI fallback pool plan](docs/free-ai-fallback-pool.md).