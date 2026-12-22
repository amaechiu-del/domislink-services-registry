# DomisLink Universal Integration SDK

The SDK lives in the existing Services Registry repository. It defines the shared app contract without creating another registry, database, identity provider or payment engine.

Every current and future app declares OneLink, PWA, Services Registry, Branding, Audit and Deployment, plus DomisLink Pay, AdStudio and Global Language Centre. Optional centres include messaging, WhatsApp, analytics and AI. Generated manifests contain public metadata only and mark every connection unverified.

The first planned locale wave is English, French, Spanish, German, Latin, Russian, Greek, Turkish, Hindi, Swahili and Arabic using BCP 47 tags `en, fr, es, de, la, ru, el, tr, hi, sw, ar`. Cyprus is represented by both Greek and Turkish; “Hindu” is interpreted as Hindi. `plannedLocales` records targets; `supportedLocales` records only language bundles that are complete, reviewed and functionally accepted in that app. An untranslated app falls back to its default instead of claiming unsupported language coverage. Continue adding languages and regional variants from the IANA Language Subtag Registry through reviewed waves. Details: `docs/language-rollout-plan.json`.

Locale utilities negotiate user preference, route locale and `Accept-Language`, provide source fallback, right-to-left document direction and currency formatting. Apps own versioned message bundles. Review payment, legal, safety, consent, assessment and other high-consequence content before publication.

Every app offers an authenticated advertising entry. AdStudio owns campaign creation and delivery; DomisLink Pay owns checkout intents, provider adapters and verified payment events. Start with the approved Paystack route and add providers according to supported merchant and market capability. Do not activate a paid campaign before server-side payment verification.

An unpaid subscription must not shut off unrelated app services or hide saved data. Use disclosed usage windows; a user may wait for the timer reset or subscribe to skip the wait.

Schema v1 manifests require reviewed migration to v2. Existing files are never overwritten. Run `node --test tests/*.test.mjs` for SDK checks; tests do not prove live connectivity or rollout.
