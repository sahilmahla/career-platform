# Master Execution Plan — `career-platform`

> **Blueprint:** [docs/SAD.md](docs/SAD.md)  
> **Strategy:** [docs/B2B-STRATEGY.md](docs/B2B-STRATEGY.md)  
> **Status legend:** `[x]` Done · `[ ]` To do · `(~)` Partial / needs rebuild per SAD

Every task has a concrete deliverable and acceptance criteria. Do not skip ahead to polish/scale tasks before the foundation works end-to-end against real PostgreSQL.

---

## Phase 0 — Decisions & Alignment (Gate before rebuild)

- [x] `P0-1` Complete end-to-end SAD covering B2C, B2B, Go backend verdict, regional pricing, UI/UX design system, security, SEO, and deployment (`docs/SAD.md`).
- [ ] `P0-2` Confirm final **brand name & domain** (single edit in `brand.ts` + env vars).
- [ ] `P0-3` Approve **Go API + Worker (`services/api`) + PostgreSQL 17** backend architecture (replacing Next.js Route Handlers as the core backend, zero Supabase dependency).
- [ ] `P0-4` Approve **Editorial Utility** UI direction (`#FAFAF8` warm paper, `#163A2E` forest ink OR `#1E3A5F` deep blue, `Instrument Serif` + `IBM Plex Sans`/`Mono`, crisp `1px` hairlines — banning generic blurred blobs & bubbly cards).
- [ ] `P0-5` Confirm Merchant of Record choice (`Paddle` recommended for B2B invoices/VAT, or `Lemon Squeezy`).

---

## Phase 1 — Real Go Backend Foundation (`services/api`)

**Goal:** Production-grade, portable Go modular monolith + PostgreSQL 17 replacing prototype Route Handlers.

- [ ] `P1-1` Scaffold `services/api` (`go mod`, `cmd/api/main.go`, `internal/config`, structured `slog` JSON logger, graceful shutdown, `--mode=api|worker`).
  - *Done when:* `go build ./...`, `go vet ./...`, `/healthz` and `/readyz` pass.
- [ ] `P1-2` Add database layer (`pgx/v5` pool, transaction helper, SQL migration runner executing `database/migrations/*.sql` idempotently).
  - *Done when:* Migrations `0001..0007` run cleanly on a fresh `postgres:17-alpine` container.
- [ ] `P1-3` Add remaining SQL migrations:
  - [ ] `0003_auth_verification_and_rbac.sql` (email verify, password reset, `is_admin`, `company_invites`, verification status)
  - [ ] `0004_background_queue_and_audit.sql` (`background_jobs` with `SKIP LOCKED`, immutable `audit_logs`)
  - [ ] `0005_billing_entitlements_and_credits.sql` (`pricing_regions`, `subscriptions`, `job_post_credits`, `usage_counters`)
  - [ ] `0006_skills_taxonomy_and_scorecards.sql` (`skill_aliases`, `applicant_scorecards`, `applicant_stage_history`, `blind_screening_enabled`)
  - [ ] `0007_notifications_and_moderation.sql` (`notification_preferences`, `job_alerts`, `abuse_reports`)
- [ ] `P1-4` Implement `internal/auth` (`argon2id` hashing, SHA-256 DB sessions, `HttpOnly`/`Secure`/`SameSite=Lax` cookies, CSRF origin check, email verification, password reset, Google OAuth, rate limiter).
  - *Done when:* Auth unit + integration tests cover register, verify, login, logout, reset, expired session, rate limit, and account deletion.
- [ ] `P1-5` Implement `internal/orgs` (create company, work-email / DNS TXT domain verification, invite/remove members, RBAC middleware: `owner | recruiter | hiring_manager | viewer`).
  - *Done when:* Negative isolation test proves Tenant A cannot read/modify Tenant B's jobs, batches, or applicants.
- [ ] `P1-6` Implement `internal/storage` (local disk dev adapter + S3-compatible adapter for Cloudflare R2/MinIO/S3/B2, magic-byte validation, SHA-256 dedup, short-lived signed download URLs).
- [ ] `P1-7` Implement `internal/queue` (PostgreSQL `FOR UPDATE SKIP LOCKED` worker pool, retries with exponential backoff, dead-letter visibility).
- [ ] `P1-8` Write `services/api/openapi.yaml` contract + update `.github/workflows/ci.yml` with Go job (`gofmt`, `go vet`, `go test -race`, `govulncheck`, `go build`).
- [ ] `P1-9` Update `compose.yml` + `Dockerfile.api` + `Dockerfile.web` (single `docker compose up` boots Postgres + API + Worker + Web cleanly).

---

## Phase 2 — Human-Crafted Design System Rebuild (`apps/web`)

**Goal:** Eliminate every trace of generic AI-template visuals; implement the **Editorial Utility** design system from SAD Section 10.

- [ ] `P2-1` Replace `globals.css`, fonts (`Instrument Serif` + `IBM Plex Sans` + `IBM Plex Mono`), tokens (`#FAFAF8` paper, `#111110` ink, `#E2E1DC` `1px` hairlines, restrained deep accent `#163A2E` or `#1E3A5F`), tabular numbers (`tabular-nums`).
- [ ] `P2-2` Build lean shared UI primitives (`Button`, `Input`, `Badge`, `HairlineCard`, `DataTable`, `SlideOverDrawer`, `Tabs`, `Skeleton`, `Toast`, `CurrencySwitcher`) — consistent `6–10px` radii, zero glowing blobs, zero sparkle icons.
- [ ] `P2-3` Rebuild top `Navbar` (audience switch: `Job Seekers` | `For Employers` | `Pricing`, region/currency switcher, clean mobile drawer) and editorial `Footer`.
- [ ] `P2-4` Redesign Homepage (`/`) — editorial serif masthead, live working PDF/DOCX drop-zone directly above the fold, 1-click real candidate & HR demos, hairline-ruled honesty comparison table, dual Candidate vs Employer paths, regional pricing matrix, clean FAQ.
- [ ] `P2-5` Build B2B App Shell (`/employer/*`) — compact left sidebar (`Overview`, `Open Roles`, `Applicants`, `Bulk Shortlists`, `Team`, `Billing`, `Settings`), crisp high-density table layout (`44px` rows), keyboard nav (`j`/`k` + `Enter` drawer).
- [ ] `P2-6` Capture and visually inspect **desktop (1440px) + mobile (390px)** screenshots of every primary route before closing Phase 2.

---

## Phase 3 — Upgraded Core Engines (Shared by B2C & B2B)

- [ ] `P3-1` Seed curated `skill_aliases` taxonomy (1,000+ skills across Tech, Data, Cloud, Product, Design, Finance, Marketing, Sales, Operations) with synonym mapping (`k8s`→`kubernetes`, `postgres`→`postgresql`, etc.).
- [ ] `P3-2` Port & upgrade scoring engine in `services/api/internal/scoring`:
  - [ ] Weighted JD zoning (`Requirements / Must Have` = `3×` vs general text = `1×`)
  - [ ] Hard must-have skill gating
  - [ ] Seniority/years heuristic
  - [ ] Verbatim resume evidence quote extraction
  - [ ] Blind-screening sanitizer (strips name, email, phone, location)
- [ ] `P3-3` Robust PDF/DOCX/TXT extraction in Go (`archive/zip` XML for DOCX, `pdftotext`/Poppler or Go PDF library + empty/scanned-PDF detection with clear user fallback).
- [ ] `P3-4` Evidence-locked tailoring engine (`internal/tailoring`): `source_fact_id` linkage, verb tightening, `[ADD METRIC]` prompts, optional PII-redacted commercial LLM adapter behind hard monthly spend cap & `ai_usage_logs`.
- [ ] `P3-5` Test corpus: build 15+ anonymized real-world synthetic resume fixtures (clean PDF, multi-column PDF, scanned empty PDF, DOCX, non-tech CV) and verify scoring stability with golden unit tests.

---

## Phase 4 — Complete B2C Candidate Experience

- [~] `P4-1` **Free PDF/DOCX ATS Analyzer** (`/` + `/ats-checker/[role]`) — connect to Go API `/v1/ats/analyze` with v2 taxonomy scoring, rate limit, and instant handoff to Tailor / Interview / Roadmap.
- [~] `P4-2` **Job Discovery (`/jobs`) & Detail (`/jobs/[slug]`):**
  - [ ] Default tab: **Direct Employer Jobs** (100% on-platform Direct Apply, zero external redirect)
  - [ ] Separate clearly labeled tab: **External Partner Feeds** (`USAJOBS`, `Remotive`, `Arbeitnow` with attribution & freshness checks)
  - [ ] Left sticky filter rail (Apply Type, Work Mode, Country, Salary, Skills, Posted Date) + live resume match % ranking + loading skeletons
  - [ ] Full on-platform reading page + Direct Apply PDF/DOCX form + Save/Report-scam actions
- [~] `P4-3` **Resume Studio (`/resume`):**
  - [ ] 50/50 split editor + true letter-ratio paper canvas
  - [ ] Redesign 3 distinct genuinely crafted templates (Classic Serif, Modern Editorial, Executive Minimal)
  - [ ] Real server-side DOCX export + selectable-text PDF export
  - [ ] Multiple saved versions synced to PostgreSQL
- [~] `P4-4` **Evidence-Locked Tailorer (`/tailor`):**
  - [ ] Keep PDF/DOCX upload + side-by-side diff editor
  - [ ] One-click "Accept suggestion" / "Fill real metric" → export straight into Resume Studio PDF/DOCX
- [~] `P4-5` **Interview Studio (`/interview`):**
  - [ ] Role-specific technical, gap, architecture, and behavioral Q&A
  - [ ] STAR rubric feedback + saved practice history per application
- [~] `P4-6` **Skill-Gap Roadmaps (`/roadmap`):**
  - [ ] Auto-pull missing skills from ATS/Tailor
  - [ ] Curated free resource catalog + portfolio project briefs + account-synced progress
- [~] `P4-7` **Application Tracker (`/tracker`):**
  - [ ] Saved → Applied → Screening → Interview → Offer → Rejected pipeline
  - [ ] Auto-create tracker row on every on-platform Direct Apply
  - [ ] Follow-up date reminders + CSV export + application analytics
- [ ] `P4-8` **Job Alerts & Notifications:** daily/weekly matching job digest email + unsubscribe link.

---

## Phase 5 — Complete B2B Employer & HR Suite

- [~] `P5-1` **Employer Landing (`/for-employers`)** — redesigned Editorial Utility B2B pitch, real sample shortlist table, regional ROI pricing calculator, direct signup.
- [ ] `P5-2` **Company Onboarding & Verification (`/employer/onboarding`):** create company profile, invite team members (`recruiter`, `hiring_manager`, `viewer`), work-email or DNS TXT verification badge.
- [~] `P5-3` **Direct Job Posting (`/employer/post-job` & `/employer/jobs`):** create/edit/pause/close direct-apply jobs, must-have skills builder, preview public `/jobs/[slug]`, applicant count KPIs, boost/featured toggle.
- [~] `P5-4` **Async Bulk Resume Shortlister (`/employer/shortlist`):**
  - [ ] Upload 1–100+ PDF/DOCX/TXT resumes via presigned S3 PUT → `202 Accepted` async Go worker queue
  - [ ] Live progress bar (SSE/poll) + error report for unreadable/scanned files
  - [ ] Keyboard-friendly Ashby-style ranked table (`j`/`k`, verdict filters, search, bulk shortlist/reject)
  - [ ] **Right-hand slide-over candidate drawer:** full parsed resume, exact evidence quotes, missing must-haves, score breakdown, blind-screening toggle, structured 1–5 scorecard, team notes & stage history
  - [ ] Downloadable **CSV & client-ready PDF shortlist report**
- [ ] `P5-5` **Unified Applicant Inbox (`/employer/applicants`):** view both Direct Apply candidates and HR bulk uploads, filter by role/stage/score, send canned status email (*Shortlisted*, *Interview Invite*, *Polite Rejection*).
- [ ] `P5-6` **Employer Overview Dashboard (`/employer`):** open roles, applicants received, shortlisted %, time-to-screen, remaining monthly CV screen credits, recent activity audit trail.
- [ ] `P5-7` **Company Public Profile (`/companies/[slug]`):** verified badge, company bio, open direct-apply roles (strong B2B & SEO value).

---

## Phase 6 — Region-Wise Pricing, Billing & Entitlements

- [ ] `P6-1` Seed `pricing_regions` table for **US (`USD`), UK (`GBP`), EU (`EUR`), CA (`CAD`), AU (`AUD`), IN (`INR`), ROW (`USD`)** matching `docs/SAD.md` Section 9.
- [ ] `P6-2` Implement edge geo detection (`CF-IPCountry` / header fallback) + persistent manual region/currency switcher (`CurrencySwitcher`) across `/`, `/for-employers`, `/pricing`, and checkout.
- [ ] `P6-3` Integrate Merchant of Record (**Paddle** or **Lemon Squeezy**) behind `internal/billing`:
  - [ ] B2C products: `sprint_7d`, `pro_monthly`, `pass_90d`
  - [ ] B2B products: `direct_job_post`, `featured_boost`, `hr_growth_monthly`, `agency_scale_monthly`
  - [ ] Idempotent webhook signature verification + `billing_events` ledger + PPP billing-country check
- [ ] `P6-4` Build server-side entitlement middleware + usage counters (`3 free ATS checks/mo`, `1 free HR pilot batch ≤ 10 CVs`, `500/2,500 screens/mo`, `3/10 seats`, `5/20 active jobs`).
- [ ] `P6-5` Build `/pricing` (unified B2C + B2B toggle with regional prices) and `/employer/billing` (current plan, invoices, upgrade/cancel, usage meters).
- [ ] `P6-6` Optional (post-validation): add `Razorpay` adapter for domestic India UPI / GST invoices if MoR card declines impact conversion.

---

## Phase 7 — Admin, Trust, Safety & Legal Compliance

- [ ] `P7-1` Build `/admin` console (strict `is_admin` guard + audit log): employer verification queue, scam/ghost job moderation (`abuse_reports`), failed background job retry, user/company suspension, manual credit grant.
- [ ] `P7-2` Implement GDPR / UK GDPR / India DPDP / CCPA workflows:
  - [ ] Explicit consent copy on upload & Direct Apply
  - [ ] Employer hiring-purpose attestation checkbox on bulk uploads
  - [ ] One-click candidate & employer data export (JSON/ZIP) and permanent account/file deletion
  - [ ] Automated retention cleanup worker (delete unreviewed expired CV blobs after configured period)
- [ ] `P7-3` Legal review & finalize `/privacy`, `/terms`, `/cookies` (if needed), and data-processing addendum (DPA) template for B2B HR customers.

---

## Phase 8 — Killer SEO & Growth Engine

- [ ] `P8-1` Dynamic `/sitemap.xml` (only indexable canonical pages + live direct-employer `/jobs/[slug]`; auto-exclude external restricted feeds & private dashboards).
- [ ] `P8-2` `JobPosting` JSON-LD **strictly on live direct-employer leaf pages**; return `410 Gone` + remove schema when jobs expire/close.
- [ ] `P8-3` Expand `/ats-checker/[role]` to 20 high-intent roles with unique checklists, bullet upgrades, salary notes, FAQs, and embedded PDF/DOCX uploader.
- [ ] `P8-4` Launch B2B SEO pages `/resume-screening/[role]` (e.g. *How to screen Backend Engineer resumes* → pre-loaded `/employer/shortlist` demo!).
- [ ] `P8-5` Privacy-friendly analytics (Plausible / Umami self-hosted or Cloudflare Web Analytics) tracking real funnels: `upload → score → signup → checkout` and `HR demo → pilot → paid post`.
- [ ] `P8-6` Seed initial real direct-apply roles & first 10 HR pilot customers (offer free 30-CV shortlist audit to hiring founders/agencies).

---

## Phase 9 — Security Hardening, Production Deploy & Ops

- [ ] `P9-1` Security pass: CSP/HSTS headers, `govulncheck`, `npm audit`, `gitleaks`, `trivy`, rate-limit stress check, cross-tenant RBAC test suite, upload fuzz test (corrupt/oversized/zip-bomb DOCX).
- [ ] `P9-2` Provision Stage 1 Linux VPS (`$5–$12/mo` Hetzner/DigitalOcean/Oracle PAYG) + Cloudflare DNS/WAF + Cloudflare R2 bucket (private) + transactional email (DKIM/SPF/DMARC).
- [ ] `P9-3` Configure daily encrypted `pg_dump` → R2/Restic backups (`7d / 4w / 6m`) + execute & log **first real restore test** into a temp DB.
- [ ] `P9-4` Wire Sentry (PII scrubbed) + hosted uptime monitor on `/readyz` and `/`.
- [ ] `P9-5` Production smoke test across all critical paths: B2C upload → tailor → DOCX/PDF export; B2B post job → direct apply → bulk batch async shortlist → scorecard → CSV export → webhook test purchase & refund.
- [ ] `P9-6` Soft launch & verify real billing webhooks before announcing publicly.

---

## Explicitly Out of Scope (Do Not Build Yet)

- Microservices / Kubernetes / Kafka / Elasticsearch (use Go modular monolith + Postgres FTS + `SKIP LOCKED` queue until metrics demand more).
- Google AdSense (hurts B2B credibility & fails review on job feeds).
- Unauthorized scraping of Greenhouse/Lever/Ashby/LinkedIn/Indeed.
- Local LLMs or unredacted customer PII sent to free consumer AI APIs.
- Native mobile apps (responsive web covers launch).
