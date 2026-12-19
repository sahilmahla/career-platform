# Software Architecture Document (SAD)

**Project:** `career-platform` (working name — single-file configurable in `brand.ts`)  
**Document Version:** 1.0  
**Last Updated:** 2026-12-20  
**Status:** Master Blueprint (Source of Truth for Rebuild & Production Launch)  
**Scope:** Two-Sided Commercial Platform — **B2C (Job Seekers)** + **B2B (Companies, HR & Recruiting Teams)** + **Platform Ops / Admin**

---

## Table of Contents

1. [Executive Summary & Product Thesis](#1-executive-summary--product-thesis)
2. [Honest Backend Verdict: Should We Use Supabase?](#2-honest-backend-verdict-should-we-use-supabase)
3. [Stakeholders, Personas & Core Journeys](#3-stakeholders-personas--core-journeys)
4. [Target Architecture & System Diagrams](#4-target-architecture--system-diagrams)
5. [Domain Modules & Service Boundaries](#5-domain-modules--service-boundaries)
6. [Data Architecture & Multi-Tenant Model](#6-data-architecture--multi-tenant-model)
7. [API Design & Contract Standards](#7-api-design--contract-standards)
8. [Asynchronous Processing, Ingestion & Scoring Pipeline](#8-asynchronous-processing-ingestion--scoring-pipeline)
9. [Region-Wise Pricing, Currencies & Unit Economics](#9-region-wise-pricing-currencies--unit-economics)
10. [UI/UX Design System Specification (Human-Crafted, Non-Template)](#10-uiux-design-system-specification-human-crafted-non-template)
11. [Security, Privacy & Regional Compliance](#11-security-privacy--regional-compliance)
12. [SEO & Organic Growth Architecture](#12-seo--organic-growth-architecture)
13. [Deployment Topology, Portability & Scaling Plan](#13-deployment-topology-portability--scaling-plan)
14. [Observability, Backups, DR & SLOs](#14-observability-backups-dr--slos)
15. [Cost Projection by Stage](#15-cost-projection-by-stage)
16. [Architecture Decision Records (Summary)](#16-architecture-decision-records-summary)
17. [Open Decisions Required Before Execution](#17-open-decisions-required-before-execution)

---

## 1. Executive Summary & Product Thesis

### 1.1 What We Are Building
A **commercial, two-sided hiring and career platform** that serves:

- **B2C — Job Seekers:** Discover verified direct-apply jobs (without bouncing straight to rival job boards), benchmark PDF/DOCX resumes against real roles with transparent scoring, edit & export ATS-safe PDF and DOCX resumes, tailor bullets honestly without fabricated metrics, prepare for role-specific interviews, close skill gaps with structured roadmaps, and track applications.
- **B2B — Companies, HR Departments & Recruiters:** Post native **Direct-Apply** jobs (keeping candidates on-platform), screen **bulk PDF/DOCX applicant batches** (10–500+ CVs) against hard must-have gates with verifiable resume evidence quotes, collaborate inside a multi-user hiring pipeline (stages, scorecards, notes, interview scheduling links), and export compliant shortlists.
- **Platform Ops / Admin:** Moderation (anti-spam/scam jobs, fake employers), ingestion health, billing reconciliation, abuse/rate-limit controls, and GDPR/DPDP deletion queue.

### 1.2 Why Two-Sided Fixes the Business Model
1. **Solves the redirect problem:** Third-party aggregator feeds (Remotive, Arbeitnow) redirect applicants to *another* job board. Native direct-employer postings live permanently at `/jobs/[slug]` and collect applications **directly inside the employer's HR inbox**.
2. **Fixes unit economics:** Job-seeker subscriptions churn sharply the week a user gets hired (1–3 month lifecycle). Selling **direct job posts and HR bulk-shortlisting subscriptions** generates 5×–15× higher ARPU and repeat hiring revenue.
3. **One core matching engine powers both sides:** The same deterministic + evidence-backed parser and skill-matching pipeline tells a *candidate* why they miss a requirement and tells an *HR team* why a candidate ranks #1.

### 1.3 Core Non-Negotiables
- **Zero vendor lock-in:** Standard PostgreSQL, S3-compatible object storage, self-owned auth/RBAC tables, containerized backend & frontend.
- **Evidence-first integrity:** Never invent metrics, credentials, or employers on candidate resumes; never emit black-box HR rejection scores without exact resume quote evidence and human review controls.
- **Strict job-source compliance:** Never bulk-scrape unauthorized ATS boards or disguise external partner listings as direct postings.
- **Regional affordability:** Explicit region-wise pricing (`US`, `UK`, `EU`, `CA`, `AU`, `IN`, `ROW`) with Merchant-of-Record tax compliance.

---

## 2. Honest Backend Verdict: Should We Use Supabase?

Your instinct to question Supabase is **correct** for a serious two-sided commercial HR platform.

### 2.1 Where Supabase *Helps* vs Where It *Hurts* This Project

| Dimension | Supabase (BaaS) | Real Dedicated Backend (`Go API` + `PostgreSQL`) |
|---|---|---|
| Day-1 speed | Fast for CRUD prototypes | Slightly more upfront setup (1–2 days) |
| **Long-running bulk PDF/DOCX jobs** (50–500 resumes) | **Weak** — serverless timeouts, poor worker story | **Excellent** — native Go goroutines, streaming, worker pools, zero timeouts |
| **B2B multi-tenant RBAC, audit logs, billing webhooks** | Awkward split between SQL RLS + JS SDK + Edge Functions | **Clean & explicit** — one typed service layer with middleware, transactions, tests |
| **Inactivity pause & hidden cost cliff** | Free tier pauses after 1 week; Pro jumps `$25/mo` + compute add-ons | **Predictable** — cheap VPS (`$4–$12/mo`) runs API + Worker + Postgres + backups with zero surprise bills |
| **Database portability** | Auth/Storage/Realtime tied to Supabase schemas if used carelessly | **100% portable** — plain PostgreSQL 17 + S3 API (`R2`/`MinIO`/`S3`/`B2`) |
| **Testability & CI** | Needs local Supabase CLI stack (heavy on 8 GB RAM!) | `go test ./...` + one lightweight Postgres container (tiny footprint!) |

### 2.2 Final Architectural Verdict

**Do NOT use Supabase as the application backend.**

Instead, build a **real, lean, production-grade 3-piece architecture**:

1. **`apps/web` — Next.js (App Router, TypeScript)**  
   Renders SSR/SSG SEO pages, B2C workspace, and B2B HR console. Acts strictly as presentation + thin BFF proxy (no heavy PDF parsing, no bulk batch processing, no raw SQL scattered across React components).
2. **`services/api` — Go Modular Monolith (`chi` or `net/http` + `pgx/v5`)**  
   Owns **all** business logic, authentication/sessions/OAuth, B2B multi-tenant RBAC, direct-apply uploads, billing webhooks, rate limits, audit logs, matching/ATS/shortlisting engine, and REST/OpenAPI contract.
   - Compiles to a **single ~20 MB static binary** using ~15–40 MB RAM idle (huge win on your 8 GB laptop and cheap cloud VMs!).
   - Also runs the **in-process background worker mode** (`./api --mode=worker` using PostgreSQL `FOR UPDATE SKIP LOCKED` job queue — zero Redis required at launch!).
3. **`services/parser` (optional sidecar only if needed)**  
   Start with pure Go/lightweight libraries for PDF/DOCX text extraction (`unipdf`/`ledongthuc/pdf` or shelling out to `pdftotext` / `poppler-utils` + Go `archive/zip` XML reader for `.docx` — super fast and zero Node bloat!). If scanned PDF OCR or complex layout parsing is needed later, add a small Python worker consuming the same Postgres queue.

**Where does PostgreSQL live?**
- **Local dev:** Docker `postgres:17-alpine` (only running when coding/testing).
- **Early production (`$0`–`$12/mo`):** Any **plain managed PostgreSQL** (Neon free/launch, Aiven free, RDS, OR self-hosted Postgres 17 on a `$5–$10/mo` Hetzner/DigitalOcean/Oracle PAYG VM with automated encrypted Restic/`pg_dump` backups to S3/R2).
- **Because `services/api` uses pure `DATABASE_URL` + `pgx/v5`:** Moving Postgres between hosts takes minutes (`pg_dump` → `pg_restore`). Zero Supabase SDK anywhere in the codebase.

---

## 3. Stakeholders, Personas & Core Journeys

### 3.1 Personas

| Persona | Side | Goal | Willingness to Pay |
|---|---|---|---|
| **Active Job Seeker (US/UK/EU/CA/AU)** | B2C | Pass ATS screens cleanly, tailor honestly fast, land interviews | `$9`–`$39` one-time pass or `$19/mo` |
| **Fresher / Early-Career (India & Emerging)** | B2C | Understand missing skills, build first ATS-clean resume, apply directly | `₹199`–`₹999` PPP pass |
| **Hiring Founder / Startup Lead (1–30 staff)** | B2B | Post 1–3 roles, avoid reading 200 PDFs, shortlist top 10 fast | `$79`–`$99`/post or `$199`–`$249/mo` |
| **In-House HR / Technical Recruiter (30–500 staff)** | B2B | Bulk-screen folders of CVs, enforce must-haves, share evidence with hiring managers | `$249`–`$599/mo` seat/team plan |
| **Recruitment Agency** | B2B | Screen multiple client roles rapidly & export client-ready CSV/PDF shortlists | `$399`–`$799/mo` multi-client plan |
| **Platform Admin** | Ops | Verify employers, kill scam postings, monitor queues & billing | Internal |

### 3.2 Primary End-to-End Journeys

```mermaid
flowchart LR
  subgraph B2C["B2C Job Seeker Journey"]
    C1["Landing / Role SEO Page"] --> C2["Drop PDF/DOCX Resume"]
    C2 --> C3["Transparent Fit & ATS Report"]
    C3 --> C4["Tailor Diff + Resume Studio (PDF/DOCX)"]
    C4 --> C5["Direct Apply on /jobs/slug OR Track"]
    C5 --> C6["Interview Prep & Skill Roadmap"]
  end

  subgraph B2B["B2B Employer / HR Journey"]
    E1["/for-employers"] --> E2["Create Company Workspace + Verify Domain"]
    E2 --> E3["Post Direct-Apply Job OR Upload Bulk CV Batch"]
    E3 --> E4["Async Queue Parses & Scores Resumes"]
    E4 --> E5["HR Pipeline: Evidence, Must-Have Gates, Scorecards"]
    E5 --> E6["Shortlist / Interview / Export CSV & PDF Report"]
  end

  C5 -->|"Auto-scored applicant"| E5
```

---

## 4. Target Architecture & System Diagrams

### 4.1 System Context & Container Diagram

```mermaid
flowchart TD
  Browser["Web Browser (B2C & B2B Users)"] --> CDN["Cloudflare CDN / WAF / TLS"]
  CDN --> Web["apps/web (Next.js SSR/SEO + Thin Client)"]
  Web -->|"HTTPS JSON / Cookies"| API["services/api (Go REST API Modular Monolith)"]

  API --> DB[("PostgreSQL 17 (Data + FTS + Job Queue)")]
  API --> Obj[("S3-Compatible Storage (R2 / S3 / MinIO / B2)")]
  API --> Email["Transactional Email (Resend / Postmark / SES)"]
  API --> Pay["Merchant of Record (Paddle / Lemon Squeezy)"]
  API --> AI["Optional Commercial LLM API (PII-Redacted, Capped)"]

  Worker["services/api --mode=worker (Go Background Worker)"] --> DB
  Worker --> Obj
  Worker --> AI
  Worker --> Feeds["Compliant Partner Feeds (USAJOBS, Remotive, Arbeitnow)"]
  Worker --> Email
```

### 4.2 Direct Apply & Async Bulk Shortlist Sequence

```mermaid
sequenceDiagram
  actor HR as HR Recruiter
  participant Web as apps/web
  participant API as services/api (Go)
  participant S3 as Object Storage
  participant DB as PostgreSQL (Queue + Tables)
  participant W as Go Worker

  HR->>Web: Upload 50 PDF/DOCX resumes + JD + must-have skills
  Web->>API: POST /v1/employer/batches (multipart or presigned S3 PUT)
  API->>S3: Store validated files (magic-byte + size + SHA-256)
  API->>DB: Insert shortlist_batch + 50 parse_score jobs (status=queued)
  API-->>Web: 202 Accepted { batchId, status: "processing" }
  loop Concurrent workers (SKIP LOCKED)
    W->>DB: Claim next queued job
    W->>S3: Fetch resume file
    W->>W: Extract text + score must-haves + collect evidence quotes
    W->>DB: Save job_applicants row + update batch progress
  end
  Web->>API: Poll / SSE GET /v1/employer/batches/{id}
  API-->>Web: Live progress + ranked leaderboard with evidence
```

### 4.3 Repository Layout (Target Monorepo)

```text
career-platform/
├── apps/
│   └── web/                  # Next.js 16 (SSR/SEO, B2C UI, B2B HR Console)
├── services/
│   └── api/                  # Go modular monolith (HTTP API + --mode=worker)
│       ├── cmd/api/
│       ├── internal/
│       │   ├── config/       # Env & brand/pricing config
│       │   ├── auth/         # Argon2id/scrypt, sessions, OAuth, RBAC, CSRF
│       │   ├── orgs/         # Companies, invites, roles, domain verification
│       │   ├── jobs/         # Direct postings, search (FTS), partner adapters, expiry
│       │   ├── resumes/      # Upload validation, PDF/DOCX parsing, versions, export
│       │   ├── scoring/      # Deterministic ATS + B2B shortlisting + evidence quotes
│       │   ├── tailoring/    # Evidence-locked rewrite diffs + optional PII-redacted LLM
│       │   ├── applicants/   # Direct apply, HR pipeline stages, scorecards, notes
│       │   ├── interview/    # Role Q&A generation + STAR rubric evaluator
│       │   ├── roadmap/      # Skill-gap paths + official resources + progress
│       │   ├── billing/      # Regional pricing, entitlements, MoR webhooks, idempotency
│       │   ├── notify/       # Transactional email templates + job alerts
│       │   ├── queue/        # PostgreSQL SKIP LOCKED job queue
│       │   ├── storage/      # S3-compatible interface + local disk dev driver
│       │   ├── admin/        # Employer verification, moderation, queue/billing ops
│       │   └── audit/        # Immutable B2B & security audit log
│       └── go.mod
├── database/
│   └── migrations/           # Ordered plain SQL migrations (0001..N)
├── docs/
│   ├── SAD.md                # This document
│   ├── B2B-STRATEGY.md
│   ├── BUSINESS-ANALYSIS.md
│   ├── DECISIONS.md
│   └── RUNBOOK.md
├── TASKS.md                  # Master phased execution backlog
├── Dockerfile.api
├── Dockerfile.web
└── compose.yml               # Local Postgres + MinIO (optional) + API + Web
```

---

## 5. Domain Modules & Service Boundaries

| Module | Side | Core Responsibilities | Hard Guarantees |
|---|---|---|---|
| `auth` | Shared | Email/password (`argon2id`), Google/GitHub OAuth, email verification, password reset, rotating HTTP-only sessions, CSRF protection, rate limiting | Never store raw tokens or plaintext passwords |
| `orgs` | B2B | Company profile, domain verification (DNS TXT or work email), team members (`owner`, `recruiter`, `hiring_manager`, `viewer`), seat enforcement | Every B2B query strictly scoped by `company_id` + role check |
| `jobs` | Both | Direct employer job lifecycle (`draft → pending_review → live → paused → closed`), slug SEO pages, partner feed sync (`remotive`, `arbeitnow`, `usajobs`), dedup, freshness checks | `apply_mode = 'direct'` never redirects off-site; external feeds always labeled & isolated |
| `resumes` | Both | Presigned upload, magic-byte check, antivirus hook (ClamAV optional in prod), PDF/DOCX extraction, structured JSON facts with stable IDs, 3 PDF + DOCX exports | 5 MB cap (configurable); private signed URLs only; never public bucket |
| `scoring` | Both | Unified deterministic engine: must-have hard gates, weighted keyword/skill taxonomy (with synonyms: `k8s`=`kubernetes`, `js`=`javascript`), years heuristic, structure & parseability checks, exact evidence quote extraction | Same engine serves B2C match % and B2B shortlist ranking; every point explained |
| `tailoring` | B2C | Fact-linked bullet rewrites (`source_fact_id`), passive-verb tightening, `[ADD METRIC]` prompts, optional PII-redacted commercial LLM enhancement behind quota | Never invent metrics, dates, companies, or unconfirmed skills |
| `applicants` | B2B | Direct-apply inbox, bulk batch screening (up to 500 resumes async), stage pipeline (`new → shortlisted → screening → interview → offer → rejected`), structured scorecards, `@mentions`/notes, bulk actions, CSV/PDF export | Blind-review toggle (optional hide name/contact/photo for bias reduction) |
| `interview` | B2C | Job-specific technical, gap, architecture, behavioral question sets, STAR practice rubric, history tracking | Optional LLM feedback only on paid/capped tiers |
| `roadmap` | B2C | Skill-gap learning paths (Beginner / Intermediate / Advanced), verified free resource links, portfolio project briefs, progress persistence | Synced to account when logged in |
| `billing` | Both | Region detection, currency display, B2C passes + B2B job-post credits/subscriptions, idempotent MoR webhooks, server-side entitlement checks, invoices | Never trust client-reported price or plan |
| `notify` | Both | Email verification, password reset, direct-apply receipt, HR "new strong match" digest, weekly job alerts, batch-complete notification | Unsubscribe headers + bounce handling |
| `admin` | Ops | Employer verification queue, scam-job takedown, abuse suspension, failed queue job retry, manual refund/credit adjustments, deletion-request monitor | Strictly restricted to `is_admin` + audit-logged |

---

## 6. Data Architecture & Multi-Tenant Model

### 6.1 Entity Relationship Overview

```mermaid
erDiagram
  USERS ||--o{ SESSIONS : has
  USERS ||--o{ COMPANY_MEMBERS : joins
  COMPANIES ||--o{ COMPANY_MEMBERS : has
  COMPANIES ||--o{ JOBS : publishes
  COMPANIES ||--o{ SHORTLIST_BATCHES : runs
  COMPANIES ||--o{ SUBSCRIPTIONS : owns
  COMPANIES ||--o{ AUDIT_LOGS : records
  JOBS ||--o{ JOB_APPLICANTS : receives
  SHORTLIST_BATCHES ||--o{ JOB_APPLICANTS : groups
  USERS ||--o{ RESUMES : uploads
  RESUMES ||--o{ RESUME_VERSIONS : spawns
  USERS ||--o{ APPLICATIONS : tracks
  USERS ||--o{ SUBSCRIPTIONS : buys
  JOBS ||--o{ ATS_ANALYSES : benchmarks
  RESUMES ||--o{ ATS_ANALYSES : scored_in
```

### 6.2 Key Schema Evolution Beyond `0002_employer_b2b.sql`
Planned migrations in `database/migrations/`:
- `0003_auth_verification_and_rbac.sql` — `email_verification_tokens`, `password_reset_tokens`, `users.is_admin`, `company_invites`, `companies.verification_status` (`unverified | email_verified | domain_verified | suspended`).
- `0004_background_queue_and_audit.sql` — `background_jobs` (`id`, `kind`, `payload_json`, `status`, `attempts`, `max_attempts`, `run_at`, `locked_by`, `locked_at`, `last_error`) with partial index on `(status, run_at)` for fast `SKIP LOCKED` polling; immutable `audit_logs`.
- `0005_billing_entitlements_and_credits.sql` — `pricing_regions`, `subscriptions` (supporting both `user_id` B2C and `company_id` B2B), `job_post_credits`, `usage_counters` (monthly quota enforcement), idempotent `billing_events`.
- `0006_skills_taxonomy_and_scorecards.sql` — normalized `skill_aliases` (so `postgres` ↔ `postgresql`, `k8s` ↔ `kubernetes`, `aws` ↔ `amazon web services`), `applicant_scorecards` (structured 1–5 ratings + hiring manager decision + comments), `applicant_stage_history`, `blind_screening_enabled`.
- `0007_notifications_and_moderation.sql` — `notification_preferences`, `job_alerts`, `abuse_reports` (flag scam/ghost postings).

### 6.3 Multi-Tenant Isolation Rules
1. Every B2B endpoint resolves `(user_id, company_id, role)` via middleware before touching any resource.
2. Every query touching `jobs`, `shortlist_batches`, `job_applicants`, `applicant_scorecards`, or `subscriptions` includes `WHERE company_id = $tenant_id`.
3. Uploaded resume files are stored under non-guessable keys: `tenants/{company_id}/applicants/{applicant_id}/{sha256}.{ext}` or `users/{user_id}/resumes/{resume_id}.{ext}`, served only through short-lived (≤ 5 min) signed URLs or authenticated streaming proxy.

---

## 7. API Design & Contract Standards

- Versioned REST JSON API under `/v1/*` documented with an OpenAPI 3.1 spec (`services/api/openapi.yaml`).
- Consistent error envelope: `{ "error": { "code": "string", "message": "string", "requestId": "string" } }`.
- Pagination: cursor-based on large lists (`jobs`, `job_applicants`, `audit_logs`).
- Rate limiting (token bucket per IP + per user/org):
  - Anonymous ATS check: `10/hour/IP`
  - Auth endpoints: `10/15min/IP` (brute-force protection)
  - Direct apply: `15/hour/IP` + email verification/honeypot anti-spam
  - Bulk shortlist uploads: plan-enforced concurrency + file-count limits
- Idempotency: `Idempotency-Key` supported on job creation, checkout session creation, and webhook ingestion.

---

## 8. Asynchronous Processing, Ingestion & Scoring Pipeline

### 8.1 PostgreSQL Job Queue (`SKIP LOCKED`)
No Redis needed until throughput exceeds ~500 jobs/sec (unlikely before 100k+ users):
- Task types: `parse_resume`, `score_applicant`, `process_shortlist_batch`, `sync_partner_feed`, `check_job_liveness`, `send_email`, `generate_pdf_report`, `cleanup_expired_files`.
- Exponential backoff with dead-letter visibility in `/admin`.

### 8.2 Scoring Accuracy Upgrade (Fixing Weak Keyword Matching)
Current heuristic regex misses synonyms and context. Target v2 deterministic engine:
1. **Skill taxonomy + alias dictionary** (`skill_aliases`, 1,000+ curated tech, data, product, design, finance, marketing, sales, and operations skills).
2. **Weighted JD zoning:** Terms inside *"Requirements / Must Have"* carry `3×` weight vs *"Nice to Have / About Us"* (`1×`).
3. **Seniority & years sanity check:** Distinguishes intern/junior/mid/senior/staff expectations without unfairly penalizing career changers.
4. **Evidence extraction:** Returns exact verbatim line(s) from the resume supporting each matched skill — zero hallucinated attribution.
5. **Optional LLM re-rank / semantic layer (paid tiers & commercial zero-training API only):** Runs **only after** PII redaction and deterministic pre-filtering, reducing token cost by ~80%.

### 8.3 Job Supply Strategy (Solving the Cold-Start & Redirect Problem)
| Tier | Source | UX Behavior | Commercial Status |
|---|---|---|---|
| **Tier 1 (Primary)** | **Direct Employer Postings** | Native `/jobs/[slug]` + on-platform Direct Apply → HR inbox | Core revenue (`$99`/post or B2B plan) |
| **Tier 2 (Optional Partner)** | **Authorized Employer ATS Feed / Opt-in XML** | Native detail page + direct company career apply URL (never rival job boards!) | Requires partner opt-in |
| **Tier 3 (Supplemental)** | **USAJOBS (US Federal), Remotive, Arbeitnow** | Clearly badged *"External Source"*, full details read on `/jobs/[id]`, shown in separate tab below Direct Jobs | Respects attribution & no-Google-Jobs rules |

**Cold-start rule:** Never launch an empty Direct Jobs tab pretending it has thousands of listings. Feature **Direct Employer Jobs** first, keep External Partner Feeds clearly separated and honest, and aggressively seed real SMB startup postings with free launch credits!

---

## 9. Region-Wise Pricing, Currencies & Unit Economics

> **Design rule:** Show **local currency** based on edge geo header (`CF-IPCountry` / `Accept-Language`) with a manual Region/Currency switcher in the header/pricing page. Enforce actual checkout currency & tax through **Merchant of Record (Paddle or Lemon Squeezy)** — never trust client-supplied prices.

### 9.1 B2C Pricing (Job Seekers — Designed for 1–3 Month Job-Search Lifecycle)

| Region | Currency | Free | 7-Day Sprint Pass (one-time) | Monthly Pro (cancel anytime) | 90-Day Search Pass (one-time) | Optional Human/Assisted Teardown |
|---|---|---|---|---|---|---|
| **United States (US)** | `USD` | `$0` | **`$9`** | **`$19/mo`** | **`$39`** | `$59` |
| **United Kingdom (UK)** | `GBP` | `£0` | **`£7`** | **`£15/mo`** | **`£29`** | `£49` |
| **European Union (EU)** | `EUR` | `€0` | **`€8`** | **`€17/mo`** | **`€35`** | `€55` |
| **Canada (CA)** | `CAD` | `C$0` | **`C$12`** | **`C$25/mo`** | **`C$52`** | `C$79` |
| **Australia (AU)** | `AUD` | `A$0` | **`A$14`** | **`A$29/mo`** | **`A$59`** | `A$89` |
| **India (IN — PPP)** | `INR` | `₹0` | **`₹199`** | **`₹499/mo`** | **`₹999`** | `₹1,499` |
| **Rest of World (ROW)** | `USD` | `$0` | **`$7`** | **`$14/mo`** | **`$29`** | `$49` |

**B2C Entitlements:**
- **Free:** Unlimited browsing & direct apply, 3 PDF/DOCX ATS checks/mo, 1 base resume, classic PDF export, 15 tracked applications, 1 interview Q&A set.
- **Sprint / Pro / 90-Day Pass:** Unlimited ATS checks, unlimited tailored resume versions, all templates + DOCX/PDF exports, full evidence-locked diffs, unlimited interview practice & roadmaps, CSV export, priority email alerts. *(If commercial LLM add-on is enabled, include a fair monthly credit cap so heavy power users never create negative margin.)*

### 9.2 B2B Pricing (Companies, HR Teams & Recruiters — Primary Revenue Engine)

| Region | Currency | Free Pilot | Single Direct Job Post (30 days) | Featured Boost Add-On | HR Growth Plan (monthly) | Agency / Scale (monthly) |
|---|---|---|---|---|---|---|
| **United States (US)** | `USD` | `$0` (1 batch ≤ 10 CVs) | **`$99`** | `+$49` | **`$249/mo`** | **`$599/mo`** |
| **United Kingdom (UK)** | `GBP` | `£0` | **`£79`** | `+£39` | **`£199/mo`** | **`£479/mo`** |
| **European Union (EU)** | `EUR` | `€0` | **`€89`** | `+€45` | **`€229/mo`** | **`€549/mo`** |
| **Canada (CA)** | `CAD` | `C$0` | **`C$129`** | `+C$65` | **`C$329/mo`** | **`C$799/mo`** |
| **Australia (AU)** | `AUD` | `A$0` | **`A$149`** | `+A$75` | **`A$369/mo`** | **`A$899/mo`** |
| **India (IN — PPP)** | `INR` | `₹0` | **`₹2,499`** | `+₹999` | **`₹6,999/mo`** | **`₹17,999/mo`** |
| **Rest of World (ROW)** | `USD` | `$0` | **`$69`** | `+$35` | **`$179/mo`** | **`$449/mo`** |

**B2B Entitlements:**
- **Free Pilot:** 1 shortlist batch (up to 10 PDF/DOCX resumes), full evidence preview, 1 sample CSV export. (Requires verified work email to prevent abuse.)
- **Direct Job Post (30 days):** 1 native `/jobs/[slug]` listing, on-platform Direct Apply inbox, auto-ranked applicant shortlist, stage pipeline, recruiter notes, CSV export.
- **HR Growth:** 5 active direct-apply jobs, up to **500 bulk CV screens/mo** (batches up to 100 files), **3 team seats**, structured scorecards, blind-screening toggle, CSV/PDF shortlist reports.
- **Agency / Scale:** 20 active jobs across **multiple client companies**, up to **2,500 CV screens/mo**, **10 team seats**, priority support, custom branding on shortlist export PDFs, API key access (later).

### 9.3 Tax, Fees & Anti-Arbitrage Rules
1. **Merchant of Record (Paddle or Lemon Squeezy):** Automatically collects & remits US sales tax, UK VAT, EU VAT, AU GST, CA GST/HST, and handles chargebacks/invoices (fees typically ~3.5–5% + $0.50).
2. **India payments:** Add **Razorpay** only after validating domestic India demand (UPI / cards / GST invoices) if MoR card declines hurt conversion; keep billing behind the `billing` adapter.
3. **PPP Anti-Arbitrage:** Verify billing-country match on PPP (`IN`) pricing via card BIN / payment country from MoR webhook; avoid locking out legitimate Indian users traveling abroad, just require matching Indian payment method for `INR` PPP rates.
4. **Annual B2B discount:** Offer `2 months free` (10× monthly) once retention is proven.

### 9.4 Path to $5,000–$10,000 Monthly Profit (Honest Math)

| Mix Example | Monthly Gross | Est. Fees + Infra + LLM | **Est. Net Profit** |
|---|---|---|---|
| **15 HR Growth (global avg $220) + 12 Direct Posts ($85) + 40 B2C passes ($25)** | `$5,320` | `~$450` (`~$270` MoR + `~$80` infra + `~$100` LLM/email) | **`~$4,870`** |
| **25 HR Growth + 20 Direct Posts + 100 B2C passes** | `$9,700` | `~$780` | **`~$8,920`** |

> **Reality check:** 15–25 paying SMB companies/recruiters is dramatically more achievable than finding 300–500 paying job seekers every single month.

---

## 10. UI/UX Design System Specification (Human-Crafted, Non-Template)

The previous UI failed the taste test because it used default SaaS clichés (glowing radial teal blob, cookie-cutter `rounded-3xl` white cards floating on light gray, generic hero-scorecard mockup, cookie-cutter bento grid).

### 10.1 Explicit "Anti-Slop" Rules (What Is BANNED)
- **NO** glowing neon/teal background blur blobs (`blur-3xl` gradients).
- **NO** default `bg-teal-700` + `bg-slate-900` AI-starter palette clones.
- **NO** `rounded-3xl` bubbly cards everywhere with floating drop shadows.
- **NO** generic 3-column icon-in-tinted-square bento grids.
- **NO** emoji badges, sparkles icons (`<Sparkles>`), or fake metric pills.
- **NO** filler marketing copy ("Supercharge", "Unlock your potential", "10x your career").

### 10.2 Creative Direction: *"Editorial Utility — Swiss Financial / Recruiting Desk"*
Think **Linear / Stripe Docs / Read.cv / Ashby / Financial Times** — calm, authoritative, high-density where users work, generous whitespace where users read, sharp `1px` borders, subtle warm-paper neutrals, and *one* confident ink + accent system.

- **Palette:**
  - **Paper Canvas:** `#FAFAF8` (warm editorial off-white — not cold clinical `#F6F8FB`)
  - **Pure Surface:** `#FFFFFF` (documents, tables, drawers)
  - **Muted Surface:** `#F2F2EE` (subtle table headers, side rails, input wells)
  - **Ink Primary:** `#111110` (deep warm charcoal-black, not harsh `#000` or generic navy)
  - **Ink Secondary:** `#5C5C57`
  - **Hairline Border:** `#E2E1DC` (crisp `1px`, **rarely** drop shadows!)
  - **Primary Accent:** Deep Forest / Slate Blue (`#163A2E` forest ink OR `#1E3A5F` deep ink blue — **zero loud cyan/teal/purple**) — used sparingly for primary CTAs and active states only!
  - **Semantic Status Colors (muted, accessible WCAG AA):**
    - Pass / Strong Shortlist: `#166534` text on `#F0FDF4` tint (`#BBF7D0` border)
    - Review / Gap: `#92400E` text on `#FFFBEB` tint (`#FDE68A` border)
    - Hold / Reject / Error: `#991B1B` text on `#FEF2F2` tint (`#FECACA` border)
- **Typography:**
  - **Display / Editorial Headlines:** `Instrument Serif` or `Newsreader` (or `Fraunces` subtle optical sizing) — **immediately breaks the generic sans-only template feel!**
  - **UI & Body:** `Inter` or `IBM Plex Sans` (`tabular-nums` for scores, salaries, dates, ranks!)
  - **Data / Monospace:** `IBM Plex Mono` (fact IDs, match fractions, salary ranges, CSV/code tokens)
- **Shape & Elevation:**
  - Crisp radii: `6px`–`8px` buttons/inputs/badges, `10px`–`12px` panels/tables (NOT `24px` bubbles!).
  - Elevation via **`1px` hairline borders and surface contrast**, reserving subtle shadows strictly for modals/popovers/drawers.
- **Density & Motion:**
  - B2B HR workspace = **tight, keyboard-friendly data-table density** (`44px` rows, sticky header, right-hand slide-over candidate drawer — like Ashby/Linear!).
  - B2C reading/editing = **calm two-column editorial split** (like Read.cv / Notion).
  - Motion: crisp `120–180ms` CSS transitions only (`transform`/`opacity`); respect `prefers-reduced-motion`.

### 10.3 Page-by-Page Wireframe Blueprint (To Replace Current UI)

1. **Homepage (`/`):**
   - **Audience switcher right in top nav:** `Job Seekers` | `Employers / HR` | `Pricing` | `Sign in`
   - **Editorial asymmetric masthead:** Serif headline left + crisp **real working drop-zone** right above the fold (no fake decorative card above the real tool!).
   - **Live interactive sample strip:** Real anonymized 1-click "See how a real PDF scores" vs "See how HR ranks 5 applicants".
   - **Clean hairline-ruled comparison table:** Honest Evidence-First Rewrite vs Typical Rewriter (editorial typography, no colored boxes).
   - **Split Dual-Path Showcase:** 2 crisp columns — *For Candidates* (links to `/jobs`, `/resume`, `/tailor`, `/interview`, `/roadmap`) vs *For Hiring Teams* (links to `/employer/shortlist`, `/employer/post-job`).
   - **Minimal pricing summary** with real region/currency toggle (`US` / `UK` / `EU` / `CA` / `AU` / `IN`).
2. **Job Board (`/jobs`) & Job Detail (`/jobs/[slug]`):**
   - Left sticky filter rail (Work Mode, Apply Type: `Direct Apply Only` vs `Partner Feeds`, Salary, Role Category, Posted Date) + clean hairline-divided job list (like Wellfound/Stripe Careers) with **inline match %** when resume loaded.
   - `/jobs/[slug]` opens full 2-column reading page with sticky Direct Apply form on right (PDF/DOCX upload, zero redirect for direct jobs!).
3. **B2B HR Shortlisting Console (`/employer/shortlist` & `/employer/dashboard`):**
   - **App-shell layout** (left compact sidebar: Overview, Open Roles, Applicants, Bulk Shortlists, Team, Billing, Settings — like Ashby/Linear, NOT a marketing webpage!).
   - Real sortable data table: Rank, Candidate, Score (tabular-nums), Must-Haves (`3/3` or `1/3` chips), Evidence preview, Stage dropdown, Blind-screen toggle, Keyboard navigation (`j`/`k` + `Enter` opens **right-hand slide-over PDF/Evidence Drawer**!).
4. **Resume Studio (`/resume`):**
   - True 50/50 split workbench: left structured accordion editor (Contact, Summary, Experience, Projects, Skills, Education) + right live letter-size paper canvas (`1:1.294` aspect ratio, subtle paper border, instant zoom, 3 distinct genuinely designed templates, one-click PDF & DOCX export).
5. **Accessibility Baseline:** WCAG 2.1 AA contrast, visible focus rings, keyboard-operable modals/drawers/tables, proper `aria-label`s, mobile bottom-sheet filters & drawers.

### 10.4 Branding Reminder
Before designing final logos/favicons/custom OG art, confirm the final product name & domain (all strings live in one config file).

---

## 11. Security, Privacy & Regional Compliance

| Area | Control |
|---|---|
| **Auth & Passwords** | `argon2id` password hashing, SHA-256 hashed opaque DB sessions, `HttpOnly`, `Secure`, `SameSite=Lax`, CSRF origin verification, account lockout / rate limits |
| **Multi-tenant RBAC** | Mandatory `company_id` + role guard on every B2B endpoint; negative unit/integration tests proving Tenant A can never read Tenant B's applicants or resumes |
| **File Upload Safety** | Magic-byte validation (`.pdf`/`.docx`/`.txt`), 5 MB cap (configurable), reject macros/executables, SHA-256 dedup, private bucket keys, short-lived signed downloads, optional ClamAV scan in prod |
| **PII & AI Safety** | Redact email/phone/URLs before any external LLM request; **never** send customer/candidate resumes to free consumer LLM tiers without zero-training / DPA terms |
| **GDPR / UK GDPR / DPDP / CCPA** | Explicit consent notice on upload & apply; employer attestation for bulk HR uploads; automated retention policy (e.g., auto-delete unreviewed applicant CVs after 12 months unless extended); one-click candidate & employer data export (JSON/CSV) and permanent deletion |
| **Bias & Fairness (HR)** | Transparent criteria, exact resume quote evidence, optional **Blind Screening Mode** (masks candidate name, email, phone, location during initial triage), mandatory human reviewer for hiring/rejection decisions |
| **Auditability** | Immutable `audit_logs` recording job posts, bulk uploads, resume downloads, stage changes, team invites, and billing changes |
| **AppSec** | CSP headers, HSTS, strict CORS, parameterized SQL (`pgx` — zero string concat), `gitleaks` pre-commit + CI, `govulncheck` + `npm audit` + Dependabot + `trivy` before launch |

---

## 12. SEO & Organic Growth Architecture

1. **Technical SEO (Next.js SSR/SSG):**
   - Clean canonical URLs, dynamic `/sitemap.xml` (only indexable pages — exclude `/settings`, `/tracker`, `/employer/*` dashboards, and external feed jobs restricted from indexing!).
   - Proper `robots.txt`, OpenGraph/Twitter images, Web App Manifest, semantic headings (`h1` once per page).
   - Core Web Vitals budget: LCP < 2.5s, CLS < 0.05, minimal client JS on marketing/SEO pages.
2. **Structured Data (JSON-LD):**
   - `WebSite` + `SoftwareApplication` + `FAQPage` on `/`
   - `JobPosting` **strictly on live direct-employer leaf pages** (`/jobs/[slug]`) — auto-return `410 Gone` / remove schema on expired jobs! (Never emit `JobPosting` on Remotive listings, honoring their terms!)
   - `BreadcrumbList` + `FAQPage` on `/ats-checker/[role]`
3. **High-Intent Content Moats (Real Value, Not Thin pSEO Spam):**
   - Role ATS Checkers (`/ats-checker/[role]`): expand to 20–30 curated, high-search-volume roles (US/UK/EU/CA/AU/IN) with real checklists, bullet transformations, salary context, and embedded uploader.
   - B2B HR Templates & Landing Pages (`/for-employers`, `/resume-screening/[role]` — e.g. *"Resume screening criteria for Backend Engineers"* linking directly into `/employer/shortlist`!).
   - Direct Company Pages (`/companies/[slug]`) once verified employers publish roles.
4. **Never rely on AdSense** (hurts B2B credibility and fails review on aggregated content).

---

## 13. Deployment Topology, Portability & Scaling Plan

| Stage | Topology | Why |
|---|---|---|
| **Stage 1 — MVP Launch (0–5k users, first 20 HR teams)** | 1× Linux VPS (e.g., Hetzner CX22 / DigitalOcean / Oracle PAYG) running **Docker Compose**: Caddy (auto TLS) + `apps/web` + `services/api` + `services/api --mode=worker` + `postgres:17` + Cloudflare R2 (10 GB free, `$0` egress) + Cloudflare DNS/CDN | Ultra-simple, **~$5–$12/mo**, zero Supabase pause, zero serverless timeout, 100% portable! |
| **Stage 2 — Growth (5k–50k users)** | Managed PostgreSQL (with automated PITR + read replica if needed), separate API/Worker containers (2× API replicas behind load balancer), R2/S3 lifecycle rules, dedicated PDF/OCR worker only if scanned PDFs demand it | Predictable horizontal scaling without rewriting |
| **Stage 3 — Scale (50k+ users)** | Multi-region CDN/edge caching, connection pooling (`pgbouncer`), dedicated search engine (Meilisearch/OpenSearch) **only when Postgres FTS p95 exceeds 150 ms**, Redis queue **only if Postgres `SKIP LOCKED` saturates** | Evidence-driven complexity only |

---

## 14. Observability, Backups, DR & SLOs

- **Structured JSON logs** (`slog` in Go) with `requestId`, `userId`, `companyId`, route, latency, status (zero secrets/resume text logged!).
- **Metrics & Health:** `/healthz` (liveness) + `/readyz` (DB ping + queue lag).
- **Error Tracking:** Sentry (PII scrubbed before send).
- **Uptime:** External hosted uptime probe (e.g., Better Stack / UptimeRobot free tier) pinging `/readyz` + homepage every 1–5 min.
- **Backups:** Daily encrypted `pg_dump` uploaded to separate S3/R2 bucket via Restic/cron (`7 daily, 4 weekly, 6 monthly`) + **quarterly real restore drill** into a temp DB.
- **Initial Targets (SLOs):** 99.5% API availability (Stage 1), p95 API latency < 300 ms (non-upload routes), bulk 30-resume batch completed < 20s, RPO ≤ 24h, RTO ≤ 2h.

---

## 15. Cost Projection by Stage (USD / month)

| Stage | Compute + Web | PostgreSQL + Backups | Object Storage (R2/S3) | Transactional Email | Optional Commercial LLM (PII-redacted) | Monitoring | **Total Infra/mo** |
|---|---|---|---|---|---|---|---|
| **Dev / Local** | `$0` (laptop) | `$0` (Docker) | `$0` (local disk) | `$0` (console) | `$0` (deterministic) | `$0` | **`$0`** |
| **Launch (0–2k users, 10 HR teams)** | `$5–$12` (1 VPS) | `$0` (on VPS + R2 backup) | `$0` (≤ 10 GB free) | `$0` (≤ 3k emails) | `$0–$20` (capped) | `$0` | **`$5–$32/mo`** |
| **Growth (10k users, 50 HR teams)** | `$24–$60` | `$25–$60` (managed PG) | `$2–$10` | `$20` | `$40–$150` (capped) | `$0–$26` | **`$111–$326/mo`** |
| **Scale (100k users, 250 HR teams)** | `$150–$400` | `$180–$450` | `$20–$60` | `$60–$150` | `$300–$1,200` | `$50–$100` | **`$760–$2,360/mo`** |

*(Excludes Merchant-of-Record transaction fees ~3.5–5% + fixed fee per sale and ~$12/yr domain.)*

---

## 16. Architecture Decision Records (Summary)

| ADR | Decision | Key Rationale |
|---|---|---|
| ADR-0001 | Single-file brand config | Rename domain/brand anytime with zero code churn |
| ADR-0002 | Modular monolith before microservices | Fastest ship, lowest ops burden, clean module boundaries |
| ADR-0003 | Legal-first job sources + direct apply | Eliminates ToS/ban risk & solves rival-board redirect problem |
| ADR-0004 | Deterministic-first scoring + evidence-locked diffs | Transparent scores, zero fabricated metrics, ~80% lower AI cost |
| ADR-0005 | Zero vendor lock-in | Standard Postgres, S3 storage, self-owned auth, Docker deploy |
| **ADR-0006** | **Go API + Worker (`services/api`) instead of Supabase** | Real backend for bulk CV batches, strict B2B RBAC, tiny RAM, predictable VPS cost |
| **ADR-0007** | **PostgreSQL `SKIP LOCKED` queue before Redis** | Cuts infra dependency & ops complexity at launch |
| **ADR-0008** | **Editorial Utility UI design system** | Replaces generic AI-template visuals with calm, high-trust human product craft |
| **ADR-0009** | **Regional PPP pricing via Merchant of Record** | Captures US/UK/EU/CA/AU/IN fairly while offloading global VAT/GST compliance |

---

## 17. Open Decisions Required Before Execution

1. **Final product name & domain** (updates `brand.ts`, logos, OG images, legal docs).
2. **Backend confirmation:** Approve **Go API + Worker (`services/api`) + PostgreSQL 17** (migrating business logic out of Next.js Route Handlers as laid out in `TASKS.md`).
3. **Design direction confirmation:** Approve the **Editorial Utility** palette & typography (warm paper `#FAFAF8`, deep forest `#163A2E` or deep ink blue `#1E3A5F`, `Instrument Serif` + `IBM Plex Sans`/`Mono`, crisp `1px` hairlines, Ashby-style HR dashboard).
4. **Initial launch geography & vertical:** Confirm starting with **Tech / Data / Product roles** across **US, UK, EU, CA, AU, and India**.
5. **Payment provider:** Choose **Paddle** (strong B2B invoicing & VAT/GST) vs **Lemon Squeezy** (quick indie setup) — plus optional **Razorpay** for India later.
