# DomisLink Universal Integration SDK

The SDK lives in the existing Services Registry repository. It defines the shared app contract without creating another registry, database, identity provider or payment engine.

Every current and future app declares OneLink, PWA, Services Registry, Branding, Audit and Deployment, plus DomisLink Pay, AdStudio and Global Language Centre. Optional centres include messaging, WhatsApp, analytics and AI. Generated manifests contain public metadata only and mark every connection unverified.

Standard language packs, language selection and translation updates are free for every user and are never subscription-gated; translation creation and review are DomisLink operating costs. The first planned locale wave is English, French, Spanish, German, Latin, Russian, Greek, Turkish, Hindi, Swahili and Arabic using BCP 47 tags `en, fr, es, de, la, ru, el, tr, hi, sw, ar`. Cyprus is represented by both Greek and Turkish; “Hindu” is interpreted as Hindi. `plannedLocales` records targets; `supportedLocales` records only language bundles that are complete, reviewed and functionally accepted in that app. Users may save a planned locale before its bundle is ready. The preference is retained, while the active UI locale stays at the app default and the resolver returns `localeStatus: "saved-preference-fallback"`; this is not presented as translated coverage. Truly unplanned or invalid locale tags remain rejected. Continue adding languages and regional variants from the IANA Language Subtag Registry through reviewed waves. The rollout plan also contains an international campaign target wave of 129 language tags, including Swahili for AdStudio audience preparation. Those are targeting segments only: they do not count as translated app UI or localized creative. Campaigns must use user-selected or declared language preferences and reviewed creative. Details: `docs/language-rollout-plan.json`.

Locale utilities negotiate user preference, route locale and `Accept-Language`, provide source fallback, right-to-left document direction and currency formatting. Apps own versioned message bundles. Review payment, legal, safety, consent, assessment and other high-consequence content before publication.

Every app offers an authenticated advertising entry. AdStudio owns campaign creation and delivery; DomisLink Pay owns checkout intents, provider adapters and verified payment events. Start with the approved Paystack route and add providers according to supported merchant and market capability. Do not activate a paid campaign before server-side payment verification.

An unpaid subscription must not shut off unrelated app services or hide saved data. Use disclosed usage windows; a user may wait for the timer reset or subscribe to skip the wait.

Schema v1 manifests require reviewed migration to v2. Existing files are never overwritten. Run `node --test tests/*.test.mjs` for SDK checks; tests do not prove live connectivity or rollout.


## Automatic language and currency adoption

Import `createAdoptionEngine` from `sdk/adoption.mjs` and initialize it from the app's reviewed `.domislink/adoption.json` and `.domislink/locales.json` settings. Each app and tenant uses the same resolver. Resolve once when a request/session starts and when a saved preference changes; persist an explicit user choice in the app's existing profile settings.

Language priority is saved user preference, tenant setting, app setting, route language, browser language, then app default. Currency priority is saved user preference, tenant setting, app setting, configured region-to-currency rule, then app default. Unsupported explicit currencies fail closed. The resolver returns locale, text direction, currency, selection source and matched region; use its formatter for amounts in minor units.

Set supported currencies and regional mappings per merchant/tenant configuration. No IP lookup or device geolocation is used. An unmapped region gets the configured app currency, and the UI must display the selected currency before checkout. Currency presentation never proves provider or merchant settlement eligibility.

Bootstrap creates `.domislink/adoption.json`, copies the runnable locale and adoption modules into `.domislink/sdk/`, and creates `.domislink/sdk/runtime.mjs` with the app's configured engine. The app imports `adoptionEngine` from that runtime module and calls `resolve(...)` at session/request initialization. It can bind the shared preference controller through `connectPreferenceStore({readPreferences, writePreferences, context})`; the app supplies those functions from its existing profile system. The controller validates and saves supported or planned user locale choices and resolves them through the engine. The result includes `preferredLocale`, active `locale`, and `localeStatus`; an unreviewed planned choice stays saved while the UI and document direction use the active default locale. Unsupported/unplanned choices fail closed. Currency validation remains limited to the app's configured supported currencies. This supplies the engine to each bootstrapped checkout; it does not rewrite framework-specific app startup code. Example:

```sh
node scripts/bootstrap-app.mjs --target ../domislink-church --id church --repository amaechiu-del/domislink-church --origin https://church.domislink.com --default-locale en --locales en,fr,ar --default-currency NGN --currencies NGN,USD,EUR,GBP,AED --region-currencies NG=NGN,US=USD,GB=GBP,FR=EUR,AE=AED
```

This creates reusable policy and runtime code for an app checkout. Existing apps must still adopt the SDK, configure their own reviewed bundles and regional merchant policy, and pass app-specific acceptance before the central registry marks them verified.


## Translation bundle acceptance

Use `sdk/locale-bundles.mjs` or run:

```sh
node scripts/audit-locale-bundles.mjs app.locale-bundles.json --report locale-audit.json
node scripts/audit-locale-bundles.mjs app.locale-bundles.json --require-ready
```

The input has `defaultLocale`, `plannedLocales`, `reviewedLocales` and a `bundles` object keyed by BCP 47 locale. The audit compares every planned translation with the default bundle, reports missing/extra messages and interpolation placeholder mismatches, and includes only complete reviewed locales in `supportedLocales`. The optional `--require-ready` flag is appropriate for an app release gate; don't apply it to the ecosystem-wide target list before all planned translations exist. This checks message structure and review state, not translation accuracy or legal correctness.


DomisLink prefers free/open translation resources where their licensing, quality and privacy terms permit, and available no-cost AI provider tiers within their limits. AI free-tier caps use clear reset windows; paid use is optional. Translation drafts require human review, and standard language packs remain free.


## Free AI fallback

AI-enabled apps may use `sdk/ai-pool.mjs` to route across up to ten compatible, explicitly free engines. The router observes quota, rate-limit, outage and billing-required signals, preserves task/privacy eligibility and never enables paid billing. See `docs/free-ai-fallback-pool.md` for adapter and production-state requirements. Provider adapters and production quota state are not configured by this shared SDK yet.

### Safe profile preference updates

The preference controller owns only `locale` and `currency` in the existing profile. Clearing either or both does not erase unrelated profile settings. The persisted profile is authoritative for these two keys; a stale context snapshot cannot silently resurrect a cleared preference. New changes are serialized within one controller.

For cloud synchronization across tabs/devices, provide an existing **authenticated, account/tenant-scoped** transactional or compare-and-swap adapter through `connectPreferenceStore({readPreferences, updatePreferences, context})`. Its `updatePreferences(transform)` operation must obtain the current profile, apply the synchronous pure transform inside the transaction/retry loop, and return the exact committed snapshot. On conflict, retry against the latest profile, not an earlier snapshot. Never accept an unauthenticated subject or tenant from client input. Recreate the controller and adapters when identity changes. The legacy `writePreferences` adapter is supported for a single controller, but cannot guarantee cross-device concurrency. No new database or automatic account binding is supplied by this SDK.

Language variant adoption is script-safe: the exact reviewed or planned tag wins; regional aliases may match a compatible language and writing system (for example `fr-CA` to `fr`), but Traditional Chinese must not silently become Simplified Chinese, or Latin-script Serbian become Cyrillic. An exact planned-only preference stays saved with the explicit app-default fallback until a reviewed bundle is available. Browser-derived regional currency uses the highest-quality accepted language, not the first raw header element; this remains formatting only and never performs conversion or changes a transaction currency.
