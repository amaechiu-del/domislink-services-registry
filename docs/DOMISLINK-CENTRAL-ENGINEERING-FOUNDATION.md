# DomisLink Central Engineering Foundation
Version 1.0 | 26 December 2026

## Authority and scope
Extends [DUIS](DUIS_MASTER_DIRECTIVE.md), DEIS and [direct delivery](DUIS_DIRECT_CLOUDFLARE_DELIVERY.md); applies to all current and future applications, digital buildings, mini-apps and services. Official regulatory requirements prevail. Preserve existing domain roadmaps and reconcile conflicts with owner. This is a construction specification, not deployment evidence.

## Universal architecture
GitHub-first, incremental verified commits; inspect existing source and infrastructure; reuse before building; no placeholders or duplicate services. Use existing authorized Cloudflare Workers, D1, R2; no new PocketBase or Supabase dependencies. Preserve legacy data until verified migration parity and rollback. No unauthorized provisioning, migration or production promotion.
- Experience: branded accessible mobile-first PWA, offline behavior, deep links, locale and currency adapters.
- Identity: Central SSO, tenant context, roles, consent and audit.
- Domain: deterministic workflows, validation, versioned JSON and GraphQL where applicable.
- Intelligence: AI Studio routing, Builder templates, reusable banks, local inference and approved providers.
- Data: existing tenant-scoped D1/R2 or approved legacy adapters, retention and export.
- Integration: Registry, Branding, OneLink, communications, localization and private server-side Pay. Never expose Pay as a public tile.
- Operations: central rollout tracker, reminders, dependencies, CI and hosted evidence.
- Security: least privilege, secret management, rate limits, isolation, rollback.
Digital City buildings additionally carry registry ID, geography, category, tenant ownership, permitted mini-apps and deep links. Public discovery exposes only approved metadata.

## Zero-cost AI first
Default external AI budget USD 0; paid access disabled absent explicit approval and hard cap. Routing: validated banks/cache; deterministic rules/formulas/templates; local/browser inference; authorized verified free-tier providers; explicitly approved paid provider. Exhaustion: fallback, queue or unavailable. No account rotation to circumvent limits. Verify commercial rights, privacy, quotas and model availability. No sensitive tenant data to external providers without appropriate authorization. Hardware, electricity and hosting may still cost money.
AI Studio owns orchestration, evaluation and provider registry; Builder owns tested components, templates and assembly. Track usage, cost, quality, fallback and cache hits. Tenant-aware cache keys include model, prompt and curriculum versions.
Banks: knowledge, questions, code, templates, prompts, languages, graphics, voice, formulas, workflows, intelligence/validated solutions, verification/rubrics. Record ID, version, provenance, license, tenant scope, language, domain, validation and review date. Use existing D1 metadata, R2 assets and GitHub code. Generated content is not verified until evaluated.
WAEC: question-bank quiz/exam assembly, algorithmic scheduling, validated explanations, computational problem solving, curriculum lesson assembly, rubric grading and optional AI. Gemini remains optional. Preserve Firebase identities/data until accepted migration. Candidate local technologies: Ollama, llama.cpp, WebLLM, Transformers.js, Qwen, DeepSeek, Gemma, Whisper, Piper, ComfyUI. Hosted candidates: Workers AI, Google AI Studio, Groq, Hugging Face, OpenRouter; availability unverified.

## Central rollout
One authoritative tracker; authorized OneLink dashboard; authenticated GitHub/Cloudflare events, deduplication and reconciliation. Statuses: planned, building, committed, testing, failed, blocked, verified, preview deployed, production deployed, completed. Completion requires acceptance evidence. Record app/building ID, batch, roadmap version, title, status, owner, dependencies, repository, branch, SHA, PR, test run, deployment, environment, evidence URLs, blockers, outstanding items, next action, review due, update time and approval reference. Immutable history, tenant-scoped access and explicit scope denominators.
Reminder defaults: immediate failures/security incidents; critical blockers 6h; outstanding 24h; stalled 48h; weekly roadmap; monthly cost/security audit. Deduplicate, respect preferences and quiet hours, escalate unresolved issues. Shared dashboard, push, email, WhatsApp and Telegram. No claim of active reminders before verified delivery.

## Roadmaps
CRT-001 inventory; 002 schema; 003 GitHub sync; 004 Cloudflare sync; 005 built/outstanding; 006 reminders; 007 dashboard; 008 app adapters; 009 OneLink; 010 AI analysis; 011 dependencies; 012 security/acceptance; 013 history/export; 014 adoption.
ZAI-001 inventory; 002 policy; 003 banks; 004 provider registry; 005 fallback; 006 cost monitoring; 007 local models; 008 browser inference; 009 Builder banks; 010 Studio generation; 011 deterministic education; 012 voice/language/graphics; 013 queues; 014 adapters; 015 reuse CRT; 016 security/quality/cost acceptance.
CEF-001 canonical repository; 002 foundation; 003 policy; 004 agent instructions; 005 adoption.
Start inventories in parallel; reconcile existing resources before schema changes; pilot WAEC, Builder and AI Studio before wider rollout.

## Application adoption
WAEC and schools: curriculum, questions, schedules and rubrics. Aviation Academy/PPL/FlightSim: validated curriculum and simulations. Logbooks/Verify: deterministic hours, milestones and verification. AI Studio/Builder: shared routing and banks. DABO/WhatsApp: CRM and workflows. Church: membership, finance and communication. Store/SellNow/Ads: catalogs and creative assets. Digital City/Linkups: geographic registry, consent and discovery. OneLink/SSO/Registry: discovery, identity and governance. Pay: private infrastructure. Summit/Meet and future apps: domain workflows plus shared adapters. This is not an exhaustive verified inventory.

## Repository adoption and acceptance
Pin this foundation in AGENTS.md and architecture docs; maintain app-specific manifest with version, bindings, applicable requirements, approved exceptions, batches and evidence. Avoid divergent copies. Before each batch inspect latest source, reconcile outstanding work and verify cost/security policy. After each batch run relevant functional, isolation, secret scan, lockfile, build and dry-run checks; record actual evidence and hosted acceptance separately. Report Built, Verified, Outstanding, Blocked, Next, Reminder. No automatic production promotion.

## Historical WAEC baseline
Static repair CI passed at a47d728; Worker routing tests/dry-run passed at cc575dd. Request security c3b47be, Firebase auth 0c78d88 and Gemini adapter be5e657 committed on feat/waec-workers-api; integration and latest validation unverified. Hosted preview, rate limits, authenticated endpoints, central AI/SSO, migration parity, CRT and production acceptance outstanding. Recheck latest source.
