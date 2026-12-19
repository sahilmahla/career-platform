# Architecture Decision Records — `career-platform`

## ADR-0001: Use brand-agnostic working name (`career-platform`)
- **Date:** 2026-12-19
- **Status:** Accepted
- **Context:** Final product name and domain are not decided yet.
- **Decision:** Use `career-platform` as the repo slug and keep every user-facing name, domain, email, and tagline in a single `src/config/brand.ts` module.
- **Consequences:** Zero rework when renaming before launch.

## ADR-0002: Modular monolith instead of microservices
- **Date:** 2026-12-19
- **Status:** Proposed (pending founder approval)
- **Context:** Target is a lean, profitable MVP in ~7 days with low operating cost and one founder/agent.
- **Decision:** Start with one full-stack Next.js (TypeScript) modular monolith + Supabase PostgreSQL (with FTS) + Cloudflare R2 + scheduled ingestion via GitHub Actions/Cron. Extract a Go/Python worker only if parsing or ingestion hits measurable limits.
- **Alternatives considered:** Separate Go API + Next.js web + Python AI service + Redis + Meilisearch (rejected: 3x slower to ship, higher operational overhead, zero user benefit in Week 1).
- **Consequences:** Fastest time to revenue; easy to split modules later because internal boundaries are explicit.

## ADR-0003: Legal-first job sources + user-pasted JD wedge
- **Date:** 2026-12-19
- **Status:** Accepted
- **Context:** Adzuna free tier is 14-day trial only for commercial use; Greenhouse/Lever/Ashby public board APIs are single-tenant endpoints; Reed restricts commercial DB reuse.
- **Decision:** Use only legally permitted sources in MVP (USAJOBS, Remotive with link-back & no Google Jobs syndication, Arbeitnow with link-back) plus universal user-pasted JD analysis. Design a `JobSource` adapter for future licensed feeds.
- **Consequences:** Smaller initial job catalog, zero legal/ban risk, stronger product trust.

## ADR-0004: Deterministic-first ATS engine + evidence-locked AI
- **Date:** 2026-12-19
- **Status:** Accepted
- **Context:** Calling an LLM for every scan is expensive, opaque, and risks hallucinated resume metrics.
- **Decision:** Score formatting, sections, length, and keyword overlap deterministically first ($0). Cache JD extractions by hash. Redact PII before LLM calls. Require `source_fact_id` on every rewritten bullet; emit `[ADD METRIC]` instead of inventing numbers.
- **Consequences:** Lower cost, transparent scores, high user trust.

## ADR-0005: Complete vendor portability (zero lock-in)
- **Date:** 2026-12-19
- **Status:** Accepted
- **Context:** Founder does not want any third-party platform (Supabase, Cloudflare, AI provider, payment provider) to lock in the product or force surprise pricing later.
- **Decision:**
  - **Database:** Plain standard PostgreSQL SQL migrations (`database/migrations/`), accessed only via `DATABASE_URL`. Own `users`, `sessions`, and `oauth_accounts` tables in `public` — do NOT reference `auth.users` or vendor-specific schemas.
  - **Auth:** Abstracted behind `src/lib/auth.ts` (self-owned session/OAuth tables compatible with Better Auth / Auth.js).
  - **Storage:** Abstracted behind `src/lib/storage.ts` (`local` disk in dev, S3-compatible API in prod — works with R2, MinIO, S3, Backblaze B2).
  - **AI:** Abstracted behind `src/modules/ai-gateway/` (OpenAI-compatible API, deterministic mode works with $0).
  - **Jobs:** Pluggable `JobSource` adapter interface.
  - **Billing:** Isolated `billing` module (swappable between Paddle / Lemon Squeezy / Stripe).
  - **Hosting:** Standard Next.js standalone build (`output: 'standalone'`) runnable on Cloudflare, Oracle VM, Coolify, Fly.io, or any Linux host.
- **Consequences:** Switching any infrastructure vendor is a config + data-dump task (`pg_dump`/`pg_restore`), never a rewrite.
