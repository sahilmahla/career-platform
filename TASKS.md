# Master Execution Plan — `career-platform`

> **Blueprint:** [docs/SAD.md](docs/SAD.md)  
> **Strategy:** [docs/B2B-STRATEGY.md](docs/B2B-STRATEGY.md)  
> **Status legend:** `[x]` Done · `[~]` Partial / needs live DB or external provider · `[ ]` To do

Every task has a concrete deliverable and acceptance criteria. Do not claim a feature is complete against production until verified with a real PostgreSQL instance and live credentials.

---

## Phase 0 — Decisions & Alignment

- [x] `P0-1` Complete end-to-end SAD covering B2C, B2B, Go backend verdict, regional pricing, UI/UX design system, security, SEO, and deployment (`docs/SAD.md`).
- [ ] `P0-2` Confirm final **brand name & domain** (single edit in `apps/web/src/config/brand.ts` + env vars).
- [x] `P0-3` Approved **Go API + Worker (`services/api`) + PostgreSQL 17** backend architecture (zero Supabase dependency).
- [x] `P0-4` Approved **Editorial Utility** UI direction (`#FAFAF8` warm paper, `#163A2E` forest ink, `Instrument Serif` + `IBM Plex Sans`/`Mono`, crisp `1px` hairlines).
- [ ] `P0-5` Confirm Merchant of Record choice (`Paddle` recommended for B2B invoices/VAT, or `Lemon Squeezy`) and supply live webhook secret & price IDs.

---

## Phase 1 — Real Go Backend Foundation (`services/api`)

**Goal:** Production-grade, portable Go modular monolith + PostgreSQL 17.

- [x] `P1-1` Scaffold `services/api` (`go mod`, `cmd/api/main.go`, `internal/config`, structured `slog` JSON logger, graceful shutdown, `--mode=api|worker|migrate`).
- [x] `P1-2` Add database layer (`pgx/v5` pool, SQL migration runner executing `database/migrations/*.sql` idempotently).
- [x] `P1-3` Squashed production schema (`database/migrations/0001_schema.sql` + `0002_seed_reference.sql` covering users, sessions, companies, RBAC, skill aliases, jobs, resumes, direct applicants, scorecards, `background_jobs`, `pricing_regions`, billing, alerts, moderation, and `audit_logs`).
- [~] `P1-4` Implemented `internal/auth` (`argon2id` hashing, SHA-256 DB sessions, `HttpOnly`/`Secure`/`SameSite=Lax` cookies, rate limiter) + `/v1/auth/{register,login,logout,me}` handlers. *Pending:* live Postgres integration test, email verification, password reset, Google OAuth.
- [~] `P1-5` Implemented `companies`, `jobs`, `applicants`, `scorecards`, and `batches` handlers in `internal/httpapi/b2b_handlers.go` with RBAC middleware (`owner | recruiter | hiring_manager | viewer`) and unit test for hierarchy. *Pending:* domain verification, invites, live Postgres tenant-isolation integration test.
- [~] `P1-6` Implemented `internal/storage` (local disk dev adapter + S3-compatible interface + tests). *Pending:* live Cloudflare R2 credentials & signed URLs.
- [x] `P1-7` Implemented `internal/queue` (PostgreSQL `FOR UPDATE SKIP LOCKED` worker pool, retries with exponential backoff) + `internal/worker` (`parse_score_cv` handler updating `job_applicants` and `shortlist_batches`).
- [x] `P1-8` Wrote `services/api/openapi.yaml` (updated to v0.2.0 covering auth + B2B routes) and CI `api` job (`gofmt`, `go vet`, `go test -race`, `go build`).
- [x] `P1-9` Updated `compose.yml` + `services/api/Dockerfile.api` + `Dockerfile` for portable multi-container boot.

---

## Phase 2 — Human-Crafted Design System Rebuild (`apps/web`)

- [x] `P2-1` Replaced `globals.css`, fonts (`Instrument Serif` + `IBM Plex Sans` + `IBM Plex Mono`), tokens (`#FAFAF8`, `#FFFFFF`, `#F2F2EE`, `#111110`, `#5C5C57`, `#E2E1DC`, `#163A2E`), `tabular-nums`, `.panel`, `.resume-sheet`.
- [x] `P2-2` Unified every component and page to Editorial Utility (`zero` legacy `teal-`, `slate-`, `rounded-2xl`, `rounded-3xl`, `Sparkles`, or `blur-3xl` classes remaining across `apps/web/src/`).
- [x] `P2-3` Rebuilt top `Navbar` (audience links + region/currency switcher) and editorial `Footer` (with candidate & employer SEO links).
- [x] `P2-4` Redesigned Homepage (`/`) — editorial serif masthead, live working PDF/DOCX drop-zone above the fold, region-aware pricing, dual paths.
- [x] `P2-5` Built B2B App Shell (`EmployerShell`) and `EmployerShortlister` (high-density table, `j`/`k`/`Enter`/`Esc`, **Blind Screening toggle**, right-hand slide-over Candidate Evidence Drawer with 1–5 scorecard & notes, CSV export).
- [x] `P2-6` Visually inspected desktop & mobile headless Chromium screenshots across primary and inner routes.

---

## Phase 3 — Upgraded Core Engines (Shared by B2C & B2B)

- [~] `P3-1` Seeded starter `skill_aliases` taxonomy in `0002_seed_reference.sql` + alias-aware Go scorer (`Golang`/`Go`, `Postgres`/`PostgreSQL`, `K8s`/`Kubernetes`). *Pending:* expand to 1,000+ cross-industry skills.
- [x] `P3-2` Implemented Go scoring engine (`services/api/internal/scoring`) with must-have gates, alias matching, verbatim evidence snippet extraction, and blind-screening identity redaction (+ tests).
- [~] `P3-3` Implemented DOCX/TXT extraction and magic-byte detection in Go (`internal/resumes`) + PDF/DOCX/TXT extraction in web (`unpdf` + `mammoth`). *Pending:* add Poppler `pdftotext` sidecar in Go container for direct Go-side PDF parsing.
- [~] `P3-4` Evidence-locked tailoring engine implemented in web (`src/modules/resumes/diff.ts`) with `source_fact_id` linkage & `[ADD METRIC]` prompts. *Pending:* port to Go `internal/tailoring` + optional PII-redacted commercial LLM adapter behind hard spend cap.
- [ ] `P3-5` Build 15+ anonymized synthetic resume fixtures covering multi-column PDF, scanned empty PDF, DOCX, and non-tech CV golden tests.

---

## Phase 4 — Complete B2C Candidate Experience

- [x] `P4-1` **Free PDF/DOCX ATS Analyzer** (`/` + `/ats-checker/[role]`) styled in Editorial Utility with real file upload and transparent breakdown.
- [~] `P4-2` **Job Discovery (`/jobs`) & Detail (`/jobs/[id]`):** `All jobs` / `Direct Apply Only` / `Partner Feeds` tabs, resume match % ranking, full on-platform detail & Direct Apply form, loading skeletons. *Pending:* live DB seeding & report-scam endpoint.
- [x] `P4-3` **Resume Studio (`/resume`):** 50/50 split editor + letter-ratio `.resume-sheet`, 3 ATS-safe templates, real server-side DOCX export + print PDF export.
- [x] `P4-4` **Evidence-Locked Tailorer (`/tailor`):** PDF/DOCX upload + side-by-side fact-linked diff view.
- [x] `P4-5` **Interview Studio (`/interview`):** role-specific technical, gap, architecture, and behavioral Q&A + STAR rubric evaluator.
- [x] `P4-6` **Skill-Gap Roadmaps (`/roadmap`):** Beginner/Intermediate/Advanced roadmap with free official links, portfolio projects, and browser progress tracking.
- [x] `P4-7` **Application Tracker (`/tracker`):** Saved → Applied → Interview → Offer → Rejected → Archived pipeline + CSV export (syncs to Postgres when authenticated).
- [ ] `P4-8` **Job Alerts & Notifications:** daily/weekly matching job digest email + unsubscribe link.

---

## Phase 5 — Complete B2B Employer & HR Suite

- [x] `P5-1` **Employer Landing (`/for-employers`)** with B2B value props, role screening rubric links, and regional pricing.
- [ ] `P5-2` **Company Onboarding & Verification (`/employer/onboarding`):** self-serve company creation, team invites, work-email or DNS TXT verification badge.
- [~] `P5-3` **Direct Job Posting (`/employer/post-job`):** Editorial Utility form backed by `/api/employer/jobs`. *Pending:* edit/pause/close management view & proxy to Go API.
- [~] `P5-4` **Bulk Resume Shortlister (`/employer/shortlist`):** Ashby-style ranked table, `j`/`k` nav, Blind Screening toggle, slide-over Evidence Drawer, CSV export, plus async Go `parse_score_cv` worker queue handler. *Pending:* presigned S3 upload flow & PDF shortlist export.
- [~] `P5-5` **Unified Applicant Inbox (`/employer/applicants`):** UI route live in Editorial Utility shell. *Pending:* live DB data binding & canned status emails.
- [ ] `P5-6` **Employer Overview Dashboard (`/employer`):** live KPIs, remaining CV screen credits, recent audit trail.
- [x] `P5-7` **Company Public Profile (`/companies/[slug]`):** Editorial Utility route querying `companies` + active direct-apply `jobs` (honest offline state when `DATABASE_URL` is unset).

---

## Phase 6 — Region-Wise Pricing, Billing & Entitlements

- [x] `P6-1` Seeded `pricing_regions` for **US (`USD`), UK (`GBP`), EU (`EUR`), CA (`CAD`), AU (`AUD`), IN (`INR`), ROW (`USD`)** in `0002_seed_reference.sql` & `internal/billing`.
- [x] `P6-2` Edge geo detection (`CF-IPCountry` / query / timezone fallback) + persistent manual `RegionSwitcher` across `/`, `/for-employers`, and `/pricing`.
- [~] `P6-3` Implemented Paddle HMAC webhook signature verification in Go (`/v1/billing/webhooks/paddle`). *Pending:* live Paddle products, checkout sessions, and `billing_events` idempotency processing.
- [ ] `P6-4` Wire server-side entitlement middleware + `usage_counters` enforcement.
- [x] `P6-5` Built `/pricing` (B2C + B2B toggle with regional prices) and `/employer/billing` shell.
- [ ] `P6-6` Optional (post-validation): `Razorpay` adapter for domestic India UPI / GST invoices.

---

## Phase 7 — Admin, Trust, Safety & Legal Compliance

- [x] `P7-1` Built `/admin` operations console shell (guarded by `DATABASE_URL` + `ADMIN_EMAILS`, queries `companies`, `jobs`, `background_jobs`, and `audit_logs`).
- [ ] `P7-2` Implement GDPR / UK GDPR / India DPDP / CCPA consent checkboxes, JSON/ZIP data export, and automated retention cleanup worker.
- [ ] `P7-3` Legal review & finalize `/privacy`, `/terms`, and B2B DPA template.

---

## Phase 8 — Killer SEO & Growth Engine

- [x] `P8-1` Dynamic `/sitemap.xml` covering core routes, `/pricing`, `/ats-checker/[role]`, and `/resume-screening/[role]`.
- [ ] `P8-2` `JobPosting` JSON-LD strictly on live direct-employer `/jobs/[slug]` pages (`410 Gone` on expiry).
- [~] `P8-3` 8 curated `/ats-checker/[role]` pages with JSON-LD `BreadcrumbList` + `FAQPage` and cross-links to B2B guides. *Pending:* expand to 20 roles.
- [x] `P8-4` Launched 8 B2B SEO pages `/resume-screening/[role]` (rubric weights, must-have gate copy block, sample JD, recruiter FAQs, cross-links).
- [ ] `P8-5` Privacy-friendly analytics (Plausible / Umami / Cloudflare Web Analytics).
- [ ] `P8-6` Seed initial real direct-apply roles & first 10 HR pilot customers.

---

## Phase 9 — Security Hardening, Production Deploy & Ops

- [ ] `P9-1` Security pass: CSP/HSTS headers, `govulncheck`, `npm audit`, `gitleaks`, `trivy`, rate-limit stress test, upload fuzz test.
- [ ] `P9-2` Provision Linux VPS + Cloudflare DNS/WAF + Cloudflare R2 bucket + transactional email (DKIM/SPF/DMARC).
- [ ] `P9-3` Configure daily encrypted `pg_dump` → R2/Restic backups (`7d / 4w / 6m`) + execute & log first real restore drill.
- [ ] `P9-4` Wire Sentry (PII scrubbed) + hosted uptime monitor on `/readyz` and `/`.
- [ ] `P9-5` Live end-to-end smoke test against PostgreSQL + Paddle sandbox webhook + refund check.
- [ ] `P9-6` Soft launch & announce publicly.

---

## Explicitly Out of Scope

- Microservices / Kubernetes / Kafka / Elasticsearch.
- Google AdSense.
- Unauthorized scraping of Greenhouse/Lever/Ashby/LinkedIn/Indeed.
- Local LLMs or unredacted customer PII sent to free consumer AI APIs.
- Native mobile apps.
