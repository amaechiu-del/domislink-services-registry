# Registry local acceptance

Observed November 30, 2026 on branch `review/global-rapid-registry` in the DomisLink Services Registry repository. Implementation under test was `aa2a3680de03d5e6621bb991d388c4081cc2916d`, based on `b69dc11202a7df83de01b525d80f19d123cc2b40`.

| Milestone | Local verification | State |
|---|---|---|
| CE-09A | Versioned capability contract reuses the Universal Integration SDK. Existing catalog rows survive the additive local D1 migration. Filtering, cursor handling, signed audience, issuer, expiry and scope checks, and reader write denial passed. | Accepted locally |
| CE-09B | Inventory and discovery left service, assignment, approval and audit counts unchanged. OneLink reads through its authenticated server-side proxy using two emulated Workers with distinct D1 databases. | Accepted locally |

| Command | Exit | Result |
|---|---:|---|
| `npm test` | 0 | 14 passed, including signed authorization and actual workerd capability/D1 acceptance. |
| `node --test tests/registry-capabilities-cross-service.mjs` in OneLink at `bb6e056c3e366e823ed62263eaaa271e94e07f59` | 0 | 1 passed, including authentication, filter forwarding, redirect rejection and database separation. |

Git blobs under test were `e35965e9ba11478f7bf82778e8d1ed87e8a9074c` (`src/index.js`), `4d2b322cf07aea16d95fb7f2b2437160a6e6a91a` (`src/catalog.js`), `a14353a61a6d09d3a46c3af9ac73f84b666f7c9a` (capability migration) and `f9be23d9167861fc068880f0c18914cf79376051` (server SDK). The cross-service test pinned the Registry implementation and checked the fixture source against that commit.

Windows, Node.js 24.22.2, Wrangler 4.168.0, local Miniflare/workerd and synthetic D1 data. The fixture minted signed tokens and served local JWKS. Live issuer claims, Cloudflare inventory and approvals, staging assignments, and hosted CI remain unverified. Deployment, migration application outside the emulator, and review merge remain release gates.
