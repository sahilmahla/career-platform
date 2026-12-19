# Architecture — `career-platform` (Working Name)

> **Master Target Architecture:** See **[docs/SAD.md](SAD.md)** (v1.0) for the full B2C + B2B Software Architecture Document — including the Go backend + PostgreSQL verdict (no Supabase dependency), `SKIP LOCKED` async queue, multi-tenant RBAC, regional pricing, and Editorial Utility UI/UX design system. This file reflects the initial prototype baseline.

## Design Principles
1. **Modular monolith first** — zero microservices, zero Kubernetes, zero Redis on Day 1.
2. **Brand-configurable from line 1** — keep app name, tagline, domain, support email, and theme tokens in a single config module (`brand.config`) so renaming later takes minutes.
3. **Deterministic-first AI** — run text extraction, section detection, keyword overlap, and formatting rules in normal code *before* calling any LLM. Cache job parses by content hash.
4. **Legal-first job adapter** — pluggable `JobSource` interface; only compliant sources enabled in MVP.
5. **Strict PII boundary** — redact contact info before LLM calls; enforce row-level ownership checks on every query; support one-click data deletion.

## Recommended Stack (Lean, Low-Cost, Scales Cleanly)

| Layer | Choice | Why |
|---|---|---|
| **Web Frontend** | **Next.js (App Router) + React + TypeScript + Tailwind** | Strong SEO (SSR/ISR), fast UI iteration, great AI/ecosystem support |
| **Backend API** | **Modular monolith: Next.js Route Handlers (v1) OR Go/Python API worker** — see ADR-0002 below | **Recommendation for 7-day MVP:** start with **Next.js + TypeScript** full-stack (single repo, fastest ship, Cloudflare/Vercel friendly) + optional tiny Python/Go worker *only* when PDF/DOCX parsing or scheduled ingestion exceeds serverless CPU/time limits. Alternative if you want Go backend from Day 1: **Go (`chi`/`net/http`) + Next.js frontend**. |
| **Database & Search** | **PostgreSQL (Supabase)** + **Postgres Full-Text Search (`tsvector` + GIN)** | Zero extra search infra; handles 100k+ jobs easily with proper indexes |
| **Auth** | **Supabase Auth** (Email + Google OAuth) | Free up to 50k MAU, row-level security, fast setup |
| **File Storage** | **Cloudflare R2** (S3-compatible) | 10 GB free, **$0 egress**, clean signed URLs for uploaded resumes & exported PDFs |
| **Scheduled Ingestion** | **GitHub Actions cron** (free, runs every 6–12h) or Cloudflare Cron Trigger | No always-on worker server needed in v1! |
| **PDF Export** | Server-side HTML -> clean ATS-safe PDF (`@react-pdf/renderer` or Playwright worker later) | Zero extra infra, clean single-column selectable text (ATS friendly!) |
| **Hosting** | **Cloudflare Pages/Workers** (or Vercel Hobby for dev/non-commercial — verify commercial terms! **Cloudflare allows commercial use on free tier.**) | Stay on commercial-allowed hosting from Day 1 |
| **Payments** | **Paddle or Lemon Squeezy** (Merchant of Record) | Handles global VAT/GST for US/UK/CA/AU/IN so you don't deal with 5 tax jurisdictions |
| **Error Monitoring** | **Sentry free tier** (PII scrubbing enabled) | Catch runtime errors without self-hosting |

## High-Level System Diagram

```mermaid
flowchart TD
  User["Job Seeker (Browser / Mobile)"] --> Web["Next.js App (Cloudflare)"]
  Web --> Auth["Supabase Auth"]
  Web --> DB["PostgreSQL + FTS (Supabase)"]
  Web --> R2["Object Storage (Cloudflare R2)"]
  Web --> Parser["Deterministic Parser & ATS Engine"]
  Parser --> AI["AI Gateway (PII-redacted + Cached + Quota-gated)"]
  Cron["Scheduled Job Ingest (GitHub Actions / Cron)"] --> Adapters["JobSource Adapters (USAJOBS, Remotive, Arbeitnow)"]
  Adapters --> DB
  Web --> Pay["Payments (Paddle / Lemon Squeezy)"]
```

## Internal Module Boundaries (Modular Monolith)

```text
apps/web/src/
├── config/
│   └── brand.ts           # SINGLE place for name, domain, email, social links
├── modules/
│   ├── jobs/              # JobSource interface, USAJOBS/Remotive/Arbeitnow adapters, dedup, expiry, FTS query
│   ├── resumes/           # Upload validation, PDF/DOCX text extraction, versions, ATS-safe PDF export
│   ├── ats/               # Deterministic score engine (keywords, sections, length, readability, formatting)
│   ├── tailoring/         # Evidence-locked AI rewrite prompts, JSON schema validation, diff generator
│   ├── tracker/           # Applications CRUD, status history, notes, reminders
│   ├── billing/           # Plans, quotas, usage ledger, MoR webhooks
│   └── ai-gateway/        # Provider abstraction, PII redactor, response cache, token/cost logging, hard caps
└── lib/                   # db client, auth helpers, validation (zod), logger (secret/PII safe)
```

## AI Cost & Safety Pipeline

1. **Deterministic first:** Strip HTML, parse sections, match skills/keywords via normalized dictionary + aliases, check formatting rules. Cost: **$0**.
2. **Cache job analyses:** Hash `(normalized_jd_text)` so 100 users analyzing the same job only extract required skills **once**.
3. **Redact PII before LLM calls:** Replace candidate email, phone, URLs, and street address with placeholders (`[EMAIL]`, `[PHONE]`), restore locally after generation.
4. **Hard evidence constraint:** Structured JSON output requiring `source_fact_id` linking every rewritten bullet to an original bullet. Never allow fabricated numbers; emit `[ADD METRIC]`.
5. **Quota & cost ledger:** Every LLM call writes `{user_id, task_type, model, input_tokens, output_tokens, est_cost_usd}` to `ai_usage_logs`. Stop on quota limit — **never** silently fall back to an expensive model.

## Renaming Checklist (When Domain & Brand Are Final)
1. Edit `src/config/brand.ts` (name, tagline, domain, legal entity, support email).
2. Update logo/favicon files in `public/`.
3. Update `APP_URL` / OAuth redirect URLs in Supabase & payment provider.
4. Optionally rename GitHub repo & local folder (never breaks internal code!).
