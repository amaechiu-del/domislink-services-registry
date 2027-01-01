# DomisLink Free AI Fallback Pool

## Goal

Keep eligible AI tasks available by routing across up to ten independently approved free-tier engines. If one provider reports quota exhaustion, rate limiting or a service outage, try the next compatible engine. A provider response that indicates billing is required puts that engine on manual hold; the router never turns on paid billing.

The pool is provider-agnostic. Provider names, credentials, model choices, regions and free-tier permissions are configured separately after review. No provider or account is silently selected by this SDK.

## Runtime contract

The dependency-free router is `sdk/ai-pool.mjs`. Configure each engine with:

- unique `id` and `provider`;
- `freeTier: true` and `paidBillingEnabled: false`;
- explicit task names, such as `chat` or `translation`;
- allowed languages, regions and data classifications;
- a stable priority.

Call `createFreeAiPool({engines, invoke, stateStore})`. The `invoke(engine, request)` adapter uses the already authorized provider integration and normalizes provider responses. It may throw:
- `quota_exhausted` when the free quota is exhausted, with `retryAfterMs` when known;
- `rate_limited` with an optional retry delay;
- `unavailable` when temporary failover is safe;
- `billing_required` when the provider indicates that continued use requires billing.

Unknown errors stop the request rather than risking duplicate operations or concealing authentication, request or safety failures. Only the listed fallback cases advance to the next engine.

Example:

```js
import {createFreeAiPool} from "./sdk/ai-pool.mjs";

const pool=createFreeAiPool({
  engines: approvedFreeEngines,
  invoke: async (engine, request) => providerAdapters[engine.id].run(request),
  stateStore: sharedEngineState,
  onEvent: event => auditSafeMetadata(event)
});

try {
  const response=await pool.run({
    task:"translation",
    input:sourceText,
    locale:"fr",
    region:"NG",
    dataClass:"public",
    requestId:requestId
  });
  // response.result, response.engineId and response.fallbackCount
} catch (error) {
  if (error.code==="AI_POOL_EXHAUSTED") {
    // Show the next available/reset time when known. Keep user work intact.
  }
}
```

Never pass provider secrets in request data or audit events. The router events omit prompt content and request IDs. A host may attach its own correlation ID to a separate restricted audit record if policy permits.

## Quotas, state and reset behavior

The router tracks temporary rate-limit/unavailability cooldowns and manual billing holds. Provider adapters should supply the provider's known reset time as `retryAfterMs`; when an exhausted quota has no reset information, the conservative default cooldown is 24 hours. Rate-limit and outage cooldowns default to one minute and can be configured.

For local development, in-memory state works. Production uses a shared persistent state adapter implementing `get(engineId)` and `put(engineId, state)`, backed by an existing approved durable service. Do not provision a new database for this router. Persist only engine ID, blocked-until time, last normalized error code and manual-hold state. Use the shared state across app instances so every app sees the same provider cooldown. Provider usage dashboards remain the source for actual quota/account status; the router only infers exhaustion from adapter signals.

The router does not create accounts, keys or projects; retry another identity to bypass a provider quota; or automatically fall back to paid models. One authorized integration per provider is configured by operators.

## User behavior

- Keep the user's request and draft available when an engine fails.
- On successful fallback, disclose that another compatible engine handled the request where the product requires it.
- If all eligible free engines are unavailable, show that free AI is temporarily exhausted and the next reset estimate if known. Let the user wait or retry later.
- Paid AI remains a separate, explicit user choice. The free pool contains no paid fallback.
- Do not disable unrelated app features or hide saved work because AI capacity is exhausted.

## Privacy, language and quality

Each engine declares allowed data classifications, regions, tasks and languages. The router will not send a request to an engine outside those declared boundaries; region-restricted engines are skipped when the request region is unknown. Each provider adapter must satisfy the app's retention, privacy and content policy.

Fallback models may differ in quality, context limits and output format. Normalize their result shape in the adapter and test each supported task. AI translation is draft-only until the locale bundle audit and required human review pass. Never publish translation output automatically.

## Acceptance before adding an engine

1. Verify the provider's current free-tier terms, quota behavior, data handling, supported markets and model access.
2. Add a single authorized provider adapter with paid billing disabled.
3. Add task/language/region/data restrictions and tests for quota, outage and billing-required signals.
4. Verify cooldown persistence across app instances and ensure no prompts or credentials enter general logs.
5. Confirm fallback and exhausted states preserve user work and never create charges.
6. Record provider, terms checked date, adapter commit and acceptance evidence in the app integration record.

**Current status:** the routing engine and contract tests are implemented. Provider adapters, credentials, provider-specific free quotas and a production shared state binding are not configured yet. No live AI requests use the pool until those items pass acceptance.
