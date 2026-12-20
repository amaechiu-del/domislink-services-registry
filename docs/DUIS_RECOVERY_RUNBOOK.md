# DUIS scoped recovery — 2026-12-20

Read the machine-readable [recovery record](duis-recovery-2026-12-20.json) with the existing direct-delivery standard. It records owner authorization and the supplied Cloudflare agent's report, **not independent verification of live resources**. All other production services, databases and the education D1 provisioning hold remain unchanged. The follow-up agent report reconfirms Studio v11 and reports repeated Cloudflare denials for REC-02 and REC-04. **A denied confirmation is a stop condition; recorded chat authorization is not a substitute for a subsequent Cloudflare approval. No automatic retries or alternate mutation paths.** Do not add a deploy workflow or new credentials to this central repository.

## Authorized Cloudflare operator sequence

1. **Studio:** The agent reports v11 live at 100%. Confirm live traffic, bindings and asset behavior. Do not rotate again solely to repeat the reported recovery. Never restore any pre-rotation version that can restore the compromised signing key; recover forward using an independently reviewed secure version and fresh key if needed. Prove that a disposable pre-rotation session known to have been valid is rejected and a freshly authenticated test session is accepted at the same protected endpoint. Do not transmit either cookie in chat, GitHub Actions logs or artifacts. If no such previous test session exists, report the limitation; an arbitrary invalid cookie does not prove revocation. Source recovery and secure rollback/forward recovery are separate pending checks.
2. **DABO:** The Cloudflare approval prompt was declined again and the route remains live according to the follow-up report. Stop mutation and do not retry or bypass the denial. If fresh explicit Cloudflare approval is later obtained, re-inspect the exact route ID and mapping in the record and remove only the confirmed production-to-staging route; temporary API disruption is accepted. Recreating the same insecure route is not an approved rollback. Verify that no overlap/wildcard exposes staging, that the Pages fallback fails closed rather than reaching staging data, and that unrelated routes remain intact. Do not move staging data to production or restore the PocketBase stub. Do not infer unauthenticated customer access solely from route configuration.
3. **SSO:** The agent corrected its earlier allowlist claim after reading the deployed logic: HTTPS DomisLink origins are accepted by fallback. Do not modify the gateway just to add a redundant allowed origin. Verify Studio discovery, preflight and actual registered-client OIDC login; verify existing clients unchanged. Replacing the wildcard with a strict registry-derived allowlist is a separate compatibility/security project and requires approval before production change.
4. **High School:** The Cloudflare Access approval prompt was declined again. No Access app, policy or domain was created according to the follow-up report. Do not retry or bypass the denial. If fresh explicit Cloudflare approval is later obtained, use the original contract: Access app `EDU Staging - High School`, owner-only policy, eight-hour session and the exact hostname. The follow-up agent suggested a different application name and 24-hour session; neither change was approved. Check for existing matching apps before creation and obtain confirmation of policy enforcement before attaching the existing staging Worker custom domain. Verify unauthenticated /health redirects to the configured Access tenant, then authenticated /health, PWA and permitted bindings. Reuse the existing CACHE namespace; no D1, new KV or other infrastructure. Do not enable workers.dev or previews. Do not release academic records or public courses on this bootstrap.

## Source-only recovery

The two dashboard-managed bundles require separate, private capture; do not treat a recovered module as a deployable repository. Cloudflare's legacy script-content GET endpoint is documented at https://developers.cloudflare.com/api/workers/legacy/scripts/content/methods/get/ and is marked deprecated; this adapter intentionally targets the exact endpoint used in the agent report, not an automatic replacement or version API.

Use an existing authorized read-only token in the operator environment, the explicitly verified account ID, and an independently obtained exact module SHA-256. Do not use an exposed or broad editor credential. On Linux/macOS with Python 3:

```sh
python3 scripts/recover-worker-source.py --worker domislink-ai-studio \
  --expected-sha256 VERIFIED_MODULE_SHA256 --output-dir /absolute/private/new-studio-capture
python3 scripts/recover-worker-source.py --worker domislink-sso-gateway \
  --expected-sha256 VERIFIED_MODULE_SHA256 --output-dir /absolute/private/new-sso-capture
```

The illustrative digest must be replaced with a real verified lowercase digest. Studio's reported digest is recorded, not independently confirmed; SSO's is unset. Capture fails closed for extra modules, unknown response formats or digest mismatch. No output enters a Git checkout automatically. The capture is not pinned by Cloudflare version ID; reconcile source etag and live version before and after capture. Check for embedded credentials and private information before committing reviewed source to the existing application repo. Recover static assets from their authoritative build/source separately. Never try to reconstruct private binding values; use existing secrets through protected runtime configuration.

## Hosted observations

```sh
python3 scripts/probe-recovery-hosts.py
```

This checks only public Studio homepage status, production discovery issuer/endpoints, Studio token endpoint CORS preflight and High School Access-style redirect. It never follows redirects, uses secrets or calls DABO data paths. The recovery-branch push job runs these observations once per relevant push; ordinary CI runs offline fixture tests. A successful probe job means it ran, not that observations passed. Its JSON deliberately keeps full hosted acceptance false; no response is pending, unexpected HTTP behavior is fail. Access redirect is not equivalent to verifying policy membership. Do not treat an HTTP 200 homepage as verified auth or a working app. Record actual HTTP outcomes and separately complete the existing seven hosted acceptance checks against exact selected commits and deployed versions.
