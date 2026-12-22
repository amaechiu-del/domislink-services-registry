# DomisLink Universal Integration SDK

The SDK lives in the existing Services Registry repository. It defines the shared app contract without creating another registry, database, identity provider or payment engine.

Every current and future app declares OneLink, PWA, Services Registry, Branding, Audit and Deployment, plus DomisLink Pay, AdStudio and Global Language Centre. Optional centres include messaging, WhatsApp, analytics and AI. Generated manifests contain public metadata only and mark every connection unverified.

Each app provides BCP 47 locale tags and versioned message bundles. Shared utilities negotiate user preference, route locale and Accept-Language, fall back to the app default, set right-to-left direction and format currency using ISO precision. No language list is hard-coded; each app can declare up to 10,000 validated locale tags and add reviewed message bundles. Review legal, payment and safety translations before publication.

Every app offers an authenticated advertising entry. AdStudio owns campaign creation and delivery; DomisLink Pay owns checkout intents, provider adapters and verified payment events. Start with the approved Paystack route and add providers according to supported merchant and market capability. Do not activate a paid campaign before server-side payment verification.

An unpaid subscription must not shut off unrelated app services or hide saved data. Use disclosed usage windows; a user may wait for the timer reset or subscribe to skip the wait.

Schema v1 manifests require reviewed migration to v2. Existing files are never overwritten. Run node --test tests/*.test.mjs for SDK checks; tests do not prove live connectivity or rollout.