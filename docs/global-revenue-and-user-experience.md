# DomisLink Global Revenue and User Experience Model

Status: owner direction documented for implementation planning; fee rates, cooldown values and market-by-market launch approvals are not set here.

## 1. Product promise and access rule

DomisLink is a connected ecosystem of independent apps. Users should be able to discover services, use core app functions, keep their accounts and access their saved records without an unpaid or expired subscription turning services off.

Use time windows only to manage scarce or costly actions. When a user reaches a disclosed usage limit, pause only that next action and show:
- what reached its limit;
- the reset time and remaining wait;
- the option to subscribe or buy an appropriate credit to continue sooner;
- any price and currency before purchase.

A subscription is an optional convenience and capacity offer. Payment status alone must not hide data, delete work, disable unrelated services or block account access. A failed checkout may leave that particular order or ad campaign pending; it must not deactivate the user's other apps.

## 2. Revenue portfolio

Start with a diversified model. Do not make recurring subscriptions the sole source of revenue.

| Revenue stream | User value | DomisLink revenue basis | Guardrail |
|---|---|---|---|
| Optional business plans | More included usage, shorter waits, team seats, reporting and automation | Monthly or annual plan price | Expiry does not switch off core services or hide existing records |
| Usage credits | Flexible top-ups for costly AI, voice, bulk messaging, storage or automation | Credit sale; metered usage against purchased balance | Show rates, balance and spend cap before the action |
| Self-service advertising | Reach audiences across participating DomisLink apps | Clearly disclosed CPC, CPM, or another measured placement model, plus an optional service fee | Show campaign budget and delivery report; activate only after verified payment |
| Marketplace orders | Customer discovery and checkout across Store, SellNow and future markets | Commission on completed transactions DomisLink sources or facilitates | Keep provider fees separate; do not charge commission on unrelated merchant sales |
| Digital resources | Courses, templates, guides and reusable workflows; standard language packs are free | Sale price or disclosed creator-marketplace share for paid resources | Never charge or require a subscription for language selection, standard translation packs or their updates |
| Onboarding and training | Migration, catalogue setup, staff training and custom workflows | One-time quoted service fee | Quote scope, delivery and refund terms before payment |
| Enterprise services | Multi-branch controls, advanced reports and agreed integrations | Contracted implementation or support | Do not sell personal data or make basic user access conditional |

For usage-heavy services, consider a hybrid of a modest plan allowance plus metered credits. Show projected or actual cost before use. Define separate ledgers for plan allowances, purchased credits, provider fees, refunds and campaign spend.

## 3. Shared Ads and Pay journey

Every participating app should use one self-service advertising path:

1. The app presents an “Advertise here” action and passes its registered app ID and placement ID through an authenticated OneLink session.
2. AdStudio lets the advertiser choose apps and placements, objective, language, target market, dates, creative and maximum budget.
3. AdStudio previews the campaign and displays all DomisLink charges, provider fees, currency and any market restrictions.
4. DomisLink Pay creates a server-priced payment intent using an approved merchant and provider route.
5. A verified, idempotent provider event confirms settlement. A browser return or client-supplied “paid” flag is never proof.
6. AdStudio activates the campaign, reports delivery and spend, and stops at the advertiser's budget or end date.
7. Refunds, cancellations and unspent campaign balances follow published terms.

AdStudio owns campaign creation, moderation, placement delivery and reporting. DomisLink Pay owns payment intents, provider adapters, webhook verification, refunds and reconciliation. Publisher apps must not store payment secrets. An AdStudio or Pay outage should fail closed for new paid campaign activation while preserving access to unrelated apps.

### Required per-app integration record

Each app records:
- canonical repository, app ID and production/staging origin;
- OneLink client and approved callback;
- approved AdStudio placements and publisher identity;
- Pay application and merchant mapping;
- eligible markets, currencies and provider routes;
- campaign return route and verified webhook event contract;
- locale bundle coverage;
- test, deployment and hosted-acceptance evidence.

Keep integration state as `planned`, `configured`, `verified` or `blocked`. A generated manifest or deployment does not prove runtime connectivity.

## 4. Global payments and currencies

Keep payment providers behind a versioned adapter contract. Paystack is the initial provider path where the merchant account, country, currency, settlement account and payment method are eligible. Add other providers only through reviewed adapters and market-specific merchant configuration.

Use ISO 4217 currency codes and integer minor units in payment records. The number of subunits and supported transaction conditions can vary by currency. Do not assume that a currency shown in the UI can be charged or settled by every merchant. Validate provider and merchant eligibility before checkout and display the actual settlement currency and any conversion responsibility.

Provider support changes. Recheck official provider documentation during each market launch:
- [Paystack supported currencies](https://paystack.com/docs/v2/api/supported-currencies)
- [Paystack international payment eligibility](https://support.paystack.com/en/articles/2130690)

International card acceptance is not the same as multi-currency settlement. Display the price the merchant will actually receive in, and do not promise local settlement until it is configured and verified.

## 5. Worldwide language and locale experience

The first target wave is: English (`en`), French (`fr`), Spanish (`es`), German (`de`), Latin (`la`), Russian (`ru`), Greek (`el`), Turkish (`tr`), Hindi (`hi`), Swahili (`sw`) and Arabic (`ar`). Cyprus is represented by both Greek and Turkish; there is no single “Cypriot” language tag. “Hindu” is interpreted as Hindi.

Standard language packs, language selection and their translation updates are free to every user; they are never subscription-gated. Translation creation, review and distribution are DomisLink operating costs. Paid plans may fund other optional services, but do not unlock languages. These are rollout targets, not a claim that translated bundles already exist. Each app tracks each locale through planned → translated draft → reviewed → available. Only a complete, reviewed and functionally accepted app bundle enters that app's `supportedLocales`; the rest remain planned and use the app's explicit fallback language. The SDK records targets separately as `plannedLocales`.

Continue adding languages and regional variants in reviewed waves. Validate BCP 47 tags against the [IANA Language Subtag Registry](https://www.iana.org/assignments/language-subtag-registry/language-subtag-registry). Do not impose an English-only or fixed first-wave ceiling on future language additions.

Locale selection order:
1. user's saved preference;
2. explicit language in the route or app setting;
3. browser `Accept-Language` preferences;
4. app default.

Provide a visible language selector, locale-aware dates/numbers/currency, correct text direction and right-to-left layout where required. Preserve user-entered text and don't silently translate it. Machine-generated translations are drafts until reviewed. Human review is required for payment, legal, safety, consent, education-assessment and other high-consequence content.

Use language negotiation to select the matching version of equivalent content; language choice must not change authorization or tenant boundaries. See [W3C guidance on language negotiation](https://www.w3.org/International/questions/qa-when-lang-neg.en) and [W3C internationalization guidance](https://www.w3.org/International/quicktips/).

See [the locale rollout plan](language-rollout-plan.json) for the target list and availability policy.

## 6. User-facing improvements

- OneLink account and tenant switching across apps, with clear business and role context.
- A shared “My DomisLink” area for plans, time windows, credits, receipts, payment history, refunds and connected apps.
- In-app advertising entry with saved campaign drafts, placement preview, localized creative checks and hard budget caps.
- Clear campaign states: draft, pending review, awaiting payment, scheduled, active, paused, complete, rejected or refunded.
- Low-balance and reset reminders that never use shame or misleading urgency.
- Accessible layouts, keyboard support, readable contrast and mobile-first forms.
- Explicit consent, audience controls, opt-out and frequency caps for communications and ad delivery.
- Privacy-preserving aggregate reporting; no sale of personal data.

## 7. Product and revenue reporting

Report by app, market, currency and revenue stream:
- active users and users reaching timed limits;
- wait-to-return versus subscribe/credit conversion;
- plan, credit and marketplace gross revenue;
- provider fees, refunds, disputes and net proceeds;
- advertiser spend, impressions, clicks and campaign delivery;
- localization coverage and translation-review status;
- performance, errors and provider availability.

Do not combine currencies into a single total without an explicit, dated exchange-rate source. Label estimates as gross or net and show the calculation.

## 8. Implementation batches and acceptance

1. **Shared contract:** registry manifests require OneLink, Pay, AdStudio and language capability for new apps; locale SDK and bootstrap check pass.
2. **AdStudio–Pay sandbox:** trusted app identity, placement registry, server-priced campaign products, payment intents, signed webhook replay, idempotency and refund/reconciliation behavior pass without production traffic.
3. **Pilot apps:** integrate one commerce app and one non-commerce app. Verify self-ad flow, placement serving, user/tenant isolation, language fallback and no account lockout on payment expiry.
4. **Existing-app rollout:** inventory each repository, create a reviewed integration manifest, connect eligible placement and locale packs, record exact CI and hosted evidence.
5. **Market expansion:** add provider adapters only for approved merchant/country routes; verify checkout, settlement currency, fees and refunds per route.
6. **Production acceptance:** monitor the complete campaign lifecycle and payment ledger before enabling additional apps or placements.

### Release blockers

- DomisLink Pay currently has live payment processing disabled; keep it disabled until its independent security, merchant, webhook and reconciliation gates pass.
- AdStudio has advertiser campaign tools, but the shared campaign-to-Pay purchase and verified activation path must pass sandbox acceptance.
- No app is globally connected based only on a manifest or this policy. Mark it verified only with evidence.
- Do not provision new databases, change production traffic, expose admin routes or enable real charges through this document alone.

## 9. Decisions to set before charging users

Confirm and publish market-specific plan prices, credit rates, advertising billing units, platform fees, minimum spends, tax presentation, cancellation/refund terms and cooldown durations. Keep these in versioned pricing configuration, not scattered UI strings. Do not advertise a price or payment route until it is approved and tested for that market.


### Automated language and currency adoption

Every app uses the same shared adoption resolver and app-owned policy. On a request/session start, it selects language in this order: saved user preference → tenant setting → app setting → route locale → browser `Accept-Language` → app default. This lets the first wave and later BCP 47 languages propagate through a common runtime contract, while each app reports only its reviewed bundles as available.

Currency selection follows saved user preference → tenant setting → app setting → configured region-to-currency rule → app default. The adoption engine does not use IP address or device geolocation. Each app/merchant must configure supported ISO currency codes and region mapping; unknown regions use the configured default. An explicit unsupported currency fails closed. The resolved currency is shown before purchase, and provider/merchant charge and settlement eligibility is checked independently.

The shared bootstrapper writes `.domislink/adoption.json` and the central SDK provides the resolver and minor-unit formatter. Existing apps must adopt the SDK, configure reviewed translations and merchant policy, and pass their own acceptance checks. Generating a manifest does not make every app live or mark an integration verified.


## 10. Free language packs and AI tiers

- Prefer free or open translation resources when their licensing, quality and privacy terms allow their use.
- Prefer available no-cost AI provider tiers for translation drafts and ordinary AI free-tier capacity, within provider terms and published limits. Translation output stays a draft until reviewed; no free-tier output is published automatically.
- Standard language packs, selection and updates remain free to users even if DomisLink incurs creation or review costs.
- Give users a clearly disclosed AI free allowance and reset time. At the limit, pause only the next AI action; let the user wait for reset or optionally buy credits/subscribe to continue sooner. Do not disable unrelated app services, hide saved work or charge without an explicit purchase.
- Do not silently add paid AI or translation provider commitments. If a no-cost tier is unavailable, exhausted or unsuitable, preserve the user's fallback path and request owner approval before introducing paid infrastructure.


The Free AI Fallback Pool is specified in [docs/free-ai-fallback-pool.md](free-ai-fallback-pool.md). It can route over up to ten compatible free-tier engines, with no paid fallback; provider adapters and shared quota-state binding must be accepted before live use.
