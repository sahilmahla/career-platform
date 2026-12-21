# Master Execution Plan — `career-platform` (`ProofFit`)

> **Business Plan & Competitor Matrix:** [docs/BUSINESS-PLAN-2026.md](docs/BUSINESS-PLAN-2026.md)  
> **Architecture Blueprint:** [docs/SAD.md](docs/SAD.md)  
> **Pricing Benchmark:** [docs/PRICING-BENCHMARK.md](docs/PRICING-BENCHMARK.md)  
> **Deployment Guide:** [docs/DEPLOY-V01.md](docs/DEPLOY-V01.md)  
> **Status legend:** `[x]` Shipped & verified on `main` · `[~]` Partial / needs live DB or external keys · `[ ]` To do (prioritized)

**Zero-waste rule:** Do not spend money on servers, ads, or paid APIs before paying customers validate demand. Every new feature must pass the **"Could a user do this easily in 30 seconds in Claude?"** test.

---

## Completed Foundation (Shipped on `main` through PR #32)

### Infrastructure, Auth & Billing Readiness
- [x] `P1-1` Go modular monolith (`services/api`) + `--mode=api|worker|migrate` + graceful shutdown + OpenAPI v0.2.0.
- [x] `P1-2` Squashed PostgreSQL 17 schema (`0001_schema.sql` + `0002_seed_reference.sql`) — zero Supabase lock-in.
- [x] `P1-3` Argon2id auth + SHA-256 session cookies + D2C `AuthProvider` / `UpgradeModal` / live usage meters (`/settings`).
- [x] `P1-4` Free vs. Paid entitlements (`apps/web/src/modules/billing/entitlements.ts`), `/api/billing/checkout`, HMAC-verified `/api/billing/webhook` (Paddle-ready).
- [x] `P1-5` Competitor-benchmarked regional pricing (~10% below market) synced across web, Go API, SQL seed, and `docs/PRICING-BENCHMARK.md` (**US/UK/EU/CA/AU/IN/ROW**).
- [x] `P1-6` Automatic zero-dropdown region detection (`GET /api/region` geo headers + browser timezone/locale fallback).
- [x] `P1-7` v0.1 deployment kit (`vercel.json`, `deploy/Caddyfile`, `deploy/compose.prod.yml`, `scripts/backup-pg.sh`, `docs/DEPLOY-V01.md`).

### UI, Brand & UX Overhaul (PRs #29–#32)
- [x] `UI-1` Modern **Plus Jakarta Sans + JetBrains Mono** design system, animated aurora hero, frosted glass nav, crisp **Day & Deep Obsidian Night** palettes (`.resume-sheet` stays crisp white paper in Night mode).
- [x] `UI-2` Removed all user-facing `B2B` / `B2C` jargon — replaced with sliding **`Hiring | Careers`** switcher (`Hiring` default, URL-aware active sync).
- [x] `UI-3` Interactive homepage Hiring shortlist demo with animated SVG score rings, clickable verbatim quote evidence, and live Blind Mode toggle.
- [x] `UI-4` Above-the-fold two-column **Master-Detail `/jobs` workspace** with company monogram avatars, lazy full-JD hydration, **clean `{DetectedCountry} | Global` toggle**, optional `Include worldwide remote` checkbox, true page-number pagination, and client-side SWR query cache.

### Shipped Core Engines & Tools
- [x] **Job Index (`32,143` live roles · `29,398` direct employer ATS · `2,093` India):** Verified zero-key adapters across Greenhouse (84 boards), Ashby (15), SmartRecruiters (9 MNCs incl. India slices), Lever (11), plus 6 remote feeds + plug-in `AdzunaSource` adapter (`adzuna.ts`).
- [x] **Fast Snapshot Caching:** Build-time gzipped snapshot (`build-jobs-snapshot.ts` → `3.93 MB gz`, `.cache/` gitignored) cutting Vercel cold start from **19.05s → 330ms** (warm **25ms**, payload **189 KB → 28 KB**).
- [x] **ATS Resume Checker (`/` + `/ats-checker/[role]`):** PDF/DOCX/TXT upload, general + targeted JD modes, 5-pillar weighted rubric, raw parse simulator, Claim-vs-Proof audit, re-scan delta.
- [x] **Resume Studio (`/resume`):** **56 distinct ATS-safe templates** across 8 categories, A4/Letter canvas, live overflow/page guides, client-side **DOCX + vector PDF** export, Undo/Redo, multiple named versions.
- [x] **Evidence-Locked Tailorer (`/tailor`):** Fact-linked bullet diffs with `[ADD METRIC]` prompts (never invents metrics).
- [x] **Interview Prep Studio (`/interview`):** Timer, browser voice dictation, STAR evaluator, Story Bank, JSON export.
- [x] **Career Coach (`/coach`, `308` from `/roadmap` & `/skillmap`):** Configurable prompt-to-board timeline, drag-and-drop board, **181 verified HTTPS resources**, optional BYO-key / server AI endpoint.
- [x] **Application Tracker (`/tracker`):** Kanban + table CRM, weekly goal meter, Offer Comparison Calculator, CSV/JSON export & import.
- [x] **Employer Suite (`/employer/*`):** Overview dashboard, Onboarding + DNS TXT verification block, Direct Job Posting & Lifecycle Manager, Bulk Resume Shortlister (up to 30 CVs, Blind Mode, keyboard nav, evidence drawer, CSV export), Applicant Inbox (scorecards, canned replies, GDPR purge), Company profile (`/companies/[slug]`), Admin console (`/admin`).
- [x] **SEO Base:** 14 `/ats-checker/[role]` + 14 `/resume-screening/[role]` static pages, dynamic `/sitemap.xml`, RSS feed, `JobPosting` JSON-LD strictly on direct-employer roles.

---

## Competitive-Advantage Gap Backlog (What We Are Missing vs. Competitors)

> **Why these matter:** Every item below is explicitly chosen to **beat a verified competitor weakness** (see [BUSINESS-PLAN-2026.md](docs/BUSINESS-PLAN-2026.md)) without wasting money.

### Track A — Hiring Teams & Agencies (Beats Manatal, Zoho, Recruiterflow, Breezy, Workable, TestGorilla, hireEZ)

- [ ] **`CA-1` (P0 — Biggest Moat + Viral Loop) Shareable Client Shortlist Pack**
  - *Beats:* Raw Claude chats, Manatal (`$15–55/user`), Recruiterflow (`$119/user`), PDF email dumps.
  - *Deliverable:* One-click read-only shortlist link (local signed/encoded snapshot + Postgres-backed token) showing top N ranked candidates, Blind Mode toggle, verbatim quote evidence, missing must-haves, `Approve / Hold / Reject` client feedback buttons, and subtle *"Shortlisted with ProofFit — run your free batch"* footer (viral B2B acquisition!).
- [ ] **`CA-2` (P0 — Beats Breezy Credit Packs & hireEZ `$494/mo`) Anti-AI-Spam & Keyword-Stuffing Detector**
  - *Beats:* Breezy AI Insights credit fees, hireEZ `ResumeSense`.
  - *Deliverable:* Deterministic flags inside `EmployerShortlister` and Go `internal/scoring`: hidden white-text/tiny-font check, skill-stuffed-without-context detector, buzzword density score, duplicate/near-identical template clone detection across a batch, and suspicious timeline gaps/overlaps. Zero AI token cost!
- [ ] **`CA-3` (P1 — Beats TestGorilla `$215/mo` Annual Lock-In) Tailored Interview Verification Brief per Candidate**
  - *Deliverable:* Auto-generate 5 role-specific *"Verify in call"* questions **linked to each candidate's exact gaps & boldest claims** (e.g., *"Claimed 14k req/s in Go — ask about partitioning strategy; Kubernetes missing from CV"*). Export inside the Client Shortlist Pack & PDF dossier.
- [ ] **`CA-4` (P1 — Agency Delivery Polish) Branded Printable Shortlist PDF Dossier**
  - *Deliverable:* Clean vector `@media print` / client-side PDF export of ranked shortlist + executive summary + individual candidate evidence cards (zero server CPU cost, agency logo/name field for white-label pitching!).
- [ ] **`CA-5` (P1 — Agency Scale) High-Volume Batch Screening (30 → 200+ CVs)**
  - *Deliverable:* Chunked client-side PDF/DOCX processing queue with live progress bar + pause/resume so agencies can screen 150–250 CVs in a single flat-price batch without hitting Vercel request timeouts or paying per-credit fees.
- [ ] **`CA-6` (P2 — Agency Retention) Multi-Client Folders & Submission History**
  - *Deliverable:* Group shortlists and roles by Client Company name with status (`Open / Submitted / Interviewing / Closed`) and fee/placement notes — replaces messy spreadsheets without forcing Zoho/Manatal migration.

### Track B — Job Seekers & High-Intent SEO Fallback (Beats Teal, Rezi, Jobscan, Resume Worded, Kickresume, Raw Claude)

- [ ] **`CA-7` (P0 — Beats Duplicate Job SEO Risk) High-Intent Original SEO Tools & Pages**
  - *Why:* Aggregated job pages alone rarely rank on Google within 6 months and risk duplicate-content suppression. Original interactive tools & role content **do** rank and convert!
  - *Deliverables (zero spend, static SSG):*
    - **India CTC → In-Hand & US/UK/EU Take-Home Salary Calculator** (`/salary-calculator` — viral shareable tool!).
    - **Downloadable Resume Examples Gallery** (`/resume-examples/[role]` — rendered live from our 56-template engine!).
    - Expand `/ats-checker/[role]` & `/interview-questions/[role]` from **14 → 40+ high-volume roles** (incl. India non-tech: Accountant/CA, MBA, HR, Sales, Operations, Nurse, Digital Marketing, Fresher).
    - **Company Hiring Hubs** (`/companies/[slug]`) enriched with live count of open direct-ATS roles for top brands (Stripe, Paytm, CRED, Meesho, Bosch, Databricks, OpenAI, etc.).
- [ ] **`CA-8` (P1 — Beats Rezi `$149` & Teal `$79/qtr`) Lifetime Pass Tier + India UPI (`Razorpay`)**
  - *Deliverable:* Add one-time **Lifetime Resume Studio (`$99` / `₹2,999`)** option (undercuts Rezi's `$149`!) and optional `Razorpay` webhook adapter for frictionless Indian UPI / GST invoices.
- [ ] **`CA-9` (P1 — Beats Resume Worded `$49/mo`) LinkedIn Profile & Headline Auditor**
  - *Deliverable:* Client-side paste/PDF LinkedIn review scoring Headline, About hook, Keyword alignment to target role, and Experience impact (zero AI spend!).
- [ ] **`CA-10` (P2 — Beats Teal Chrome Ext) Evidence-Locked Cover Letter Generator + Job Clipper Bookmarklet**
  - *Deliverable:* Fact-linked 3-paragraph cover letter template generator (no hallucinated achievements) + lightweight browser bookmarklet to clip any job posting directly into `/tracker` and `/tailor`.
- [ ] **`CA-11` (P2 — Ethical Fallback Monetization) Affiliate Partnerships & Gated Free-Tier Ad Slot**
  - *Rule:* **Never** put ads on paid accounts, `/employer/*`, or thin duplicate job pages. Add a clean, swappable config-gated slot strictly for **free-tier users on original guide/tool pages** once traffic hits **50k+ monthly pageviews**, plus curated high-margin affiliate recommendations (courses/interview prep).

---

## Live Launch & Revenue Validation Blockers

- [ ] **`L-1` (P0 — Decision)** Finalize **brand name & custom domain** (`apps/web/src/config/brand.ts` + DNS on Cloudflare/Vercel).
- [ ] **`L-2` (P0 — Validation, $0)** Run **50 targeted agency/HR founder outreach DMs** offering 1 free pilot role via `/employer/shortlist` before spending on hosting.
- [ ] **`L-3` (P1 — Revenue)** Provision live **PostgreSQL 17** (`DATABASE_URL`), **Cloudflare R2** (`STORAGE_BACKEND=s3`), and **Paddle** (global) / **Razorpay** (India) credentials once customer #1 commits.
- [ ] **`L-4` (P1 — Optional Job Scale)** Add free-tier `ADZUNA_APP_ID` + `ADZUNA_APP_KEY` (and optional **Jooble** adapter) when ready to expand beyond **32,143** zero-key jobs toward **100k–200k+** persisted in PostgreSQL.
- [ ] **`L-5` (P1 — Ops)** Configure daily `scripts/backup-pg.sh` → R2 + execute & log first real restore drill + privacy-friendly analytics (Cloudflare Web Analytics / Umami).
- [ ] **`L-6` (P1 — Legal)** Review `/privacy`, `/terms`, B2B DPA, and update `support@example.com` to real domain inbox.
- [ ] **`L-7` (P2 — Quality)** Add 15+ anonymized binary PDF/DOCX golden test fixtures + Poppler `pdftotext` sidecar for Go-side PDF parsing + automated 24h job URL liveness cron.
- [ ] **`L-8` (P2 — Growth)** Wire automated email job alerts (Resend/SES/Brevo free tier) + verify `SPF/DKIM/DMARC`.
- [ ] **`L-9` (P2 — Repo Hygiene)** Decide whether `sahilmahla/career-platform` should remain `PUBLIC` or move to `PRIVATE` before adding live customer branding/commercial terms.

---

## Explicitly Out of Scope (Zero Waste)
- Microservices / Kubernetes / Kafka / Elasticsearch.
- Unauthorized scraping or CAPTCHA/anti-bot bypassing of LinkedIn, Indeed, Naukri, or Glassdoor.
- Fake/duplicated job postings to inflate counters.
- AdSense/ads on thin duplicated job listings, paid user dashboards, or employer workspaces.
- Local LLMs or unredacted customer PII sent to free consumer AI APIs.
- Native mobile apps before reaching `$5k+ MRR`.
