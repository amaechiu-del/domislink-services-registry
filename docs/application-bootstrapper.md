# DomisLink Application Bootstrapper — global integration and locale contract

Dry-run a new or existing app first:

```sh
node scripts/bootstrap-app.mjs --target ../domislink-church --id church --repository amaechiu-del/domislink-church --origin https://church.domislink.com --default-locale en --locales en,fr
```

After review, repeat with `--write`. The bootstrapper writes `.domislink/integrations.json`, `.domislink/locales.json`, `.domislink/adoption.json` and `.domislink/readiness.json`. It also copies the runnable language/currency SDK into `.domislink/sdk/` and creates a configured `.domislink/sdk/runtime.mjs` for the app to import. The runtime exports `connectPreferenceStore(...)` to bind saved choices to the app's existing profile read/write methods. It refuses to overwrite existing files. Required integrations are OneLink, PWA, Services Registry, Branding, Audit, Deployment, DomisLink Pay, AdStudio and Global Language Centre. Messaging, WhatsApp, analytics and AI remain optional per app.

Each app declares the BCP 47 locales whose complete reviewed bundles are actually available. The default planned target list is `en, fr, es, de, la, ru, el, tr, hi, sw, ar`, but the bootstrapper does not claim these languages are supported by the app. The SDK locale manifest keeps `plannedLocales` separate from `supportedLocales`. Only reviewed, functionally accepted translations belong in `supportedLocales`; until then the app falls back to its default language. Add regional variants and further languages in reviewed waves using the IANA Language Subtag Registry.

Shared locale utilities negotiate user preference, route locale and browser language, provide fallback, right-to-left direction and locale-aware currency formatting. Locale bundles stay app-owned and reviewable.

Generated integrations always start unverified. Bootstrap is not remote registration, live payment activation, deployment or proof of connection. Apps must register their app and advertising placements, connect checkout through Pay, verify provider events, and record evidence before marking integrations verified. Live payments remain subject to the central Pay service's independent activation gates.

## Language and currency adoption engine

The bootstrapper now generates `.domislink/adoption.json` in addition to integration, locale and readiness files. The shared runtime resolver is `sdk/adoption.mjs`. Supply the app's actual currencies and merchant-approved region map:

```sh
node scripts/bootstrap-app.mjs --target ../domislink-church --id church --repository amaechiu-del/domislink-church --origin https://church.domislink.com --default-locale en --locales en,fr,ar --default-currency NGN --currencies NGN,USD,EUR,GBP,AED --region-currencies NG=NGN,US=USD,GB=GBP,FR=EUR,AE=AED
```

At runtime, resolve language in this order: saved user preference → tenant setting → app setting → route → browser `Accept-Language` → app default. Resolve currency in this order: saved user preference → tenant setting → app setting → configured region mapping → app default. Explicit unsupported currencies fail closed. The engine does not use IP address or device geolocation, and it falls back to the app currency when no region is mapped.

The app must import and invoke the SDK resolver at session/request initialization and when a user preference changes. Preserve the resolved language/currency in the app's existing profile/session mechanisms; do not create a second user database. Display the chosen currency at pricing and checkout. A locale-derived or region-mapped display currency does not establish that the payment provider can charge or settle in that currency.

The central repository now supplies and bootstraps a local copy of the shared engine, so each app checkout receives the same runtime implementation and policy module. App startup/session code must import and call `adoptionEngine.resolve(...)`; the bootstrapper cannot infer the app's session lifecycle or safely rewrite framework-specific code. Each existing app still needs its own reviewed message bundles, merchant-approved currency map, and evidence before it is marked verified. The generator does not remotely modify every application repository or claim live ecosystem rollout.


The shared `sdk/preferences.mjs` controller validates saved language and currency choices, persists them using the app-supplied profile adapter, and resolves the effective display choice. This avoids adding a second user store. The host app remains responsible for associating the adapter with the authenticated user/tenant, syncing across devices, and updating visible UI when preferences change.


## Translation bundle acceptance

Use `sdk/locale-bundles.mjs` or run:

```sh
node scripts/audit-locale-bundles.mjs app.locale-bundles.json --report locale-audit.json
node scripts/audit-locale-bundles.mjs app.locale-bundles.json --require-ready
```

The input has `defaultLocale`, `plannedLocales`, `reviewedLocales` and a `bundles` object keyed by BCP 47 locale. The audit compares every planned translation with the default bundle, reports missing/extra messages and interpolation placeholder mismatches, and includes only complete reviewed locales in `supportedLocales`. The optional `--require-ready` flag is appropriate for an app release gate; don't apply it to the ecosystem-wide target list before all planned translations exist. This checks message structure and review state, not translation accuracy or legal correctness.


Standard language packs, language selection and updates are free for all app users. Do not place language availability behind subscription, credit, or payment checks.


DomisLink prefers free/open translation resources where their licensing, quality and privacy terms permit, and available no-cost AI provider tiers within their limits. AI free-tier caps use clear reset windows; paid use is optional. Translation drafts require human review, and standard language packs remain free.
