# DomisLink Application Bootstrapper — global integration and locale contract

Dry-run a new or existing app first:

```sh
node scripts/bootstrap-app.mjs --target ../domislink-church --id church --repository amaechiu-del/domislink-church --origin https://church.domislink.com --default-locale en --locales en,fr
```

After review, repeat with `--write`. The bootstrapper writes `.domislink/integrations.json`, `.domislink/locales.json` and `.domislink/readiness.json`. It refuses to overwrite existing files. Required integrations are OneLink, PWA, Services Registry, Branding, Audit, Deployment, DomisLink Pay, AdStudio and Global Language Centre. Messaging, WhatsApp, analytics and AI remain optional per app.

Each app declares the BCP 47 locales whose complete reviewed bundles are actually available. The default planned target list is `en, fr, es, de, la, ru, el, tr, hi, sw, ar`, but the bootstrapper does not claim these languages are supported by the app. The SDK locale manifest keeps `plannedLocales` separate from `supportedLocales`. Only reviewed, functionally accepted translations belong in `supportedLocales`; until then the app falls back to its default language. Add regional variants and further languages in reviewed waves using the IANA Language Subtag Registry.

Shared locale utilities negotiate user preference, route locale and browser language, provide fallback, right-to-left direction and locale-aware currency formatting. Locale bundles stay app-owned and reviewable.

Generated integrations always start unverified. Bootstrap is not remote registration, live payment activation, deployment or proof of connection. Apps must register their app and advertising placements, connect checkout through Pay, verify provider events, and record evidence before marking integrations verified. Live payments remain subject to the central Pay service's independent activation gates.