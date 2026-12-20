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

- [~] `P3-1` Seeded starter `skill_aliases` taxonomy in `0002_seed_reference.sql` + alias-aware Go scorer (`Golang`/`Go`, `Postgres`/`PostgreSQL`, `K8s`/`Kubernetes`), expanded with 40+ cross-industry skills across Data/ML, Security, Product, Design, Marketing, Sales, Finance, HR, and Ops (`I15`). *Pending:* expand to 1,000+ skills.
- [x] `P3-2` Implemented Go scoring engine (`services/api/internal/scoring`) with must-have gates, alias matching, verbatim evidence snippet extraction, and blind-screening identity redaction (+ tests).
- [~] `P3-3` Implemented DOCX/TXT extraction and magic-byte detection in Go (`internal/resumes`) + PDF/DOCX/TXT extraction in web (`unpdf` + `mammoth`). *Pending:* add Poppler `pdftotext` sidecar in Go container for direct Go-side PDF parsing.
- [x] `P3-4` Evidence-locked tailoring engine implemented in both web (`src/modules/resumes/diff.ts`) and Go (`services/api/internal/tailoring` + `POST /v1/tailor`) with `source_fact_id` linkage & `[ADD METRIC]` prompts. *Pending:* optional PII-redacted commercial LLM adapter behind hard spend cap.
- [ ] `P3-5` Build 15+ anonymized synthetic resume fixtures covering multi-column PDF, scanned empty PDF, DOCX, and non-tech CV golden tests.

---

## Phase 4 — Complete B2C Candidate Experience

- [~] `P4-1` **Free PDF/DOCX ATS Analyzer** (`/` + `/ats-checker/[role]`) styled in Editorial Utility with real file upload and transparent breakdown. *Upgraded v2 spec planned below (`F2` Best-in-Class ATS Resume Checker).*
- [~] `P4-2` **Job Discovery (`/jobs`) & Detail (`/jobs/[id]`):** `All jobs` / `Direct Apply Only` / `Partner Feeds` tabs, resume match % ranking, full on-platform detail & Direct Apply form, loading skeletons. *Upgraded v2 spec planned below (`F1` Job Board Engine).*
- [~] `P4-3` **Resume Studio (`/resume`):** 50/50 split editor + letter-ratio `.resume-sheet`, 3 ATS-safe templates, real DOCX/PDF export. *Upgraded browser-first builder spec planned below (`F3`).*
- [x] `P4-4` **Evidence-Locked Tailorer (`/tailor`):** PDF/DOCX upload + side-by-side fact-linked diff view.
- [x] `P4-5` **Interview Studio (`/interview`):** role-specific technical, gap, architecture, and behavioral Q&A + STAR rubric evaluator.
- [x] `P4-6` **SkillMap (`/skillmap`, `/roadmap` 308 redirect):** 10 balanced role blueprints (Backend, AI/LLM, Platform/DevOps, Cloud Architect, QA/SDET, Frontend, Full-Stack, Data, Security, Product — **117 topics, 41 phases**) with visual Skill Map, phased Curriculum, slide-over Topic Drawer, milestone capstones, Resume/JD gap overlay, study log & streaks, Continue CTA, Markdown/JSON export & import, plus custom ATS skill-gap planner.
- [x] `P4-7` **Application Tracker (`/tracker`):** Saved → Applied → Screening → Interview → Offer → Rejected → Archived pipeline, **Weekly Application Goal Meter**, **Offer Comparison Calculator** (net-after-commute & effective hourly rate), CSV/JSON export & import.
- [~] `P4-8` **Job Alerts & Notifications:** Local `JobAlertsManager` inside `/jobs` + cached RSS feed (`GET /api/jobs/feed.xml`). *Pending:* automated email digest sender (needs transactional email creds).

---

## Phase 5 — Complete B2B Employer & HR Suite

- [x] `P5-1` **Employer Landing (`/for-employers`)** with B2B value props, role screening rubric links, and regional pricing.
- [x] `P5-2` **Company Onboarding & Verification (`/employer/onboarding`):** self-serve company workspace profile, DNS TXT verification copy block, rubric presets, default blind screening & retention policy, and RBAC matrix (*live backend sync pending Postgres*).
- [x] `P5-3` **Direct Job Posting (`/employer/post-job`) & Job Manager (`/employer/jobs`):** Live/Paused/Closed lifecycle toggles, share links, applicant counts, knockouts, live card preview, and Go `PATCH /v1/companies/{id}/jobs/{jobId}` API.
- [~] `P5-4` **Bulk Resume Shortlister (`/employer/shortlist`):** Ashby-style ranked table, `j`/`k` nav, Blind Screening toggle, slide-over Evidence Drawer, CSV export, plus async Go `parse_score_cv` worker queue handler. *Pending:* presigned S3 upload flow & PDF shortlist export.
- [x] `P5-5` **Unified Applicant Inbox v2 (`/employer/applicants`):** Bulk stage moves, slide-over 1–5 scorecard drawer with decision chips, canned email templates, GDPR retention badge + one-click purge, and CSV export.
- [x] `P5-6` **Employer Overview Dashboard (`/employer`):** KPIs, score distribution histogram, workspace readiness checklist, quick actions, and recent inbox candidates (*live Postgres KPI endpoint `GET /v1/companies/{id}/overview` also shipped*).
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
- [x] `P7-2` GDPR / UK GDPR / India DPDP / CCPA consent checkbox on `DirectApplyForm`, hiring-purpose attestation on `EmployerShortlister`, full local workspace **Export JSON** bundle in `AccountPanel`, UI retention purge in `ApplicantInbox`, and Go `retention_cleanup` background worker (`services/api/internal/worker`).
- [ ] `P7-3` Legal review & finalize `/privacy`, `/terms`, and B2B DPA template.

---

## Phase 8 — Killer SEO & Growth Engine

- [x] `P8-1` Dynamic `/sitemap.xml` covering core routes, `/pricing`, `/ats-checker/[role]`, and `/resume-screening/[role]`.
- [x] `P8-2` `JobPosting` JSON-LD strictly on live direct-employer `/jobs/[id]` pages (`XSS`-escaped) + cached RSS feed (`GET /api/jobs/feed.xml`).
- [x] `P8-3` 14 curated `/ats-checker/[role]` pages with JSON-LD `BreadcrumbList` + `FAQPage` and cross-links to B2B guides.
- [x] `P8-4` Launched 14 B2B SEO pages `/resume-screening/[role]` (rubric weights, must-have gate copy block, sample JD, recruiter FAQs, cross-links) — **28 total static SSG role pages**.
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

## Planned Feature Upgrades (One-by-One Spec Before Next Build)

### Feature 1 — Best-in-Class Job Board Engine (`F1`)

- **Core rule (anti-middleman):** Every listing resolves to either **on-platform Direct Apply** or the **actual employer's direct career URL** — never redirect chains through spammy middleman job aggregators.
- **Launch category strategy:** Multi-category **schema/architecture from Day 1**, seeded & marketed first in **high-signal white-collar categories** (Engineering, Data/AI, Product, Design, Marketing, Sales, Finance, Operations, HR, Support). Category filters auto-hide empty categories.
- [x] `F1-1` **Universal Source Adapter Interface (`services/api/internal/jobs`):** Implemented source types (`direct`, `employer_ats_sync`, `curated_direct`, `public_api`, `licensed_feed`), middleman host blocker, and `expire_jobs` worker handler. *Pending:* live employer ATS XML/JSON fetcher & admin quick-add form.
- [x] `F1-2` **Canonical Deduplication & Quality Scoring:** Implemented trust-priority dedup (`direct > employer_ats_sync > curated_direct > licensed_feed > public_api`), white-collar category classifier, `quality_score`, and `freshness_badge` in Go & web (+ unit tests).
- [~] `F1-3` **Smart Expiry & Liveness Engine (`expire_jobs` worker):** Policy & DB expiry worker implemented (`missing_runs >= 2`, 30d/45d TTL, 2+ community reports), SSRF-safe URL guard (`internal/jobs/liveness.go` + tests, `I17`), plus `/jobs/[id]` **Report expired/suspicious** UI & `/api/jobs/[id]/report` route. *Pending:* 24h outbound `HEAD`/`GET` liveness cron.
- [x] `F1-4` **Rich Discovery UX (`/jobs`):** Auto-hiding category pills, posted-date window filter, Apply Type tabs, sort toggle (`Highest quality` / `Newest` / `Best resume match`), quality/freshness badges, resume match % ranking, **Save to Tracker**, and **2-role side-by-side compare** (`I16`).

---

### Feature 2 — Best-in-Class ATS Resume Checker (`F2`)

- **Execution model (Hybrid — tiny server load, zero fluff):** Deterministic Go + web engine (`~2–10 ms` CPU per check).
- [x] `F2-1` **Two-Mode Checker (No-JD General Audit + Targeted JD Match):** Live toggle on `AtsChecker` and `/api/ats/analyze`.
- [x] `F2-2` **Real "What the ATS Actually Sees" Parse Simulator:** Dedicated tab showing raw reading-order extracted text + parser warnings.
- [x] `F2-3` **Weighted, Transparent 5-Pillar Scoring Rubric:** Implemented in Go (`internal/scoring/audit.go`) and web (`modules/ats/analyzer.ts`) — Format 20%, Hard Skills/Must-Haves 35%, Alignment/Scope 15%, Impact/Bullets 20%, Completeness 10%.
- [x] `F2-4` **Anti-AI-Spam & "Claim vs. Proof" Consistency Audit:** Dedicated tab flagging skills listed in *Skills* with zero mentions in *Experience/Projects*, plus passive bullet detector.
- [x] `F2-5` **Actionable Priority Fixes & One-Click Handoff:** Instant buttons to `/tailor`, `/resume`, `/roadmap`, plus printable report view.
- [x] `F2-6` **Re-Scan Delta:** Tracks previous scan score in `localStorage` and shows `+X pts vs last scan` delta.
- [~] `F2-7` **Golden Test Corpus & Shareable Report:** Unit tests added in Go & web; printable report ready. *Pending:* 15+ synthetic binary PDF/DOCX fixture files.

---

### Feature 3 — Browser-First Resume Studio (`F3`)

- **Execution model (95% client-side — zero server export compute):**
- [x] `F3-1` **Structured Full Resume Builder:** Header/headline/contact, Summary, Experience (role/company/location/dates/bullets), Projects, Grouped Skills, Education, Certifications, Languages.
- [x] `F3-2` **Section Order, Visibility Toggles & Page-Fit Controls:** Move up/down reordering, hide/show toggles, **A4 vs. US Letter**, density (`compact/regular/roomy`), accent swatches, and live word/metric/page-overflow pill.
- [x] `F3-3` **56 Distinct ATS-Safe Templates (`modules/resumes/templates.ts`):** 8 categories × 7 unique declarative specs (*Modern, Classic, Tech & Data, Executive, Editorial, Academic, Graduate, Two-Column*), searchable mini-wireframe gallery, true scaled Letter/A4 paper canvas, live page-break guides (zero overflow/clipping), and independent scrollable editor + preview panes.
- [x] `F3-4` **100% Client-Side Export Engine:** Browser-side `.docx` export (`docx` `Packer.toBlob`), vector `@media print` PDF export, JSON backup/restore, and plain-text copy.
- [x] `F3-5` **Multiple Named Versions:** Create, switch, duplicate, delete versions autosaved to `localStorage` (+ optional cloud sync button).
- [x] `F3-6` **Live Embedded ATS Hygiene Pill & Action-Verb Helper:** Real-time word/metric/passive-verb/page pill, toggleable action-verb bank, 25-step Undo/Redo, `↑`/`↓` role reorder, inline passive-verb / missing-metric bullet hints (`I14`), and mobile `390×844` zero-overflow canvas (`I18`).

### Feature 4 — Browser-First Interview Prep Studio (`F4`)

- [x] `F4-1` **Targeted Mock Deck Generator:** Technical, gap-focused, architecture, and behavioral questions from JD + resume.
- [x] `F4-2` **Practice Modes (Timer + Voice Dictation):** 90s / 2m / 3m countdown timer + browser-native Web Speech API dictation (zero audio uploaded to servers).
- [x] `F4-3` **STAR Rubric Evaluator:** Coverage beats, word count, strengths, and concrete improvement notes.
- [x] `F4-4` **Reusable Personal Story Bank:** Save, delete, and tag core stories (*Leadership, Conflict, Failure, Scale & Impact, Ambiguity, Ownership*) in browser storage.
- [x] `F4-5` **Readiness Status, Questions-to-Ask & Export:** Per-question status (`Not started / Practicing / Ready`), interviewer questions checklist, and JSON export.

### Feature 5 — Browser-First Application Tracker & Job-Search CRM (`F5`)

- [x] `F5-1` **Dual View (Kanban Board + Dense Table):** `Saved → Applied → Screening → Interview → Offer → Rejected → Archived`.
- [x] `F5-2` **CRM Metadata:** Recruiter/contact, salary target, resume version used, follow-up date with **Overdue / Today** badges, and notes.
- [x] `F5-3` **Conversion Funnel Analytics:** Active pipeline, Applied→Screen %, Applied→Interview %, and overdue count.
- [x] `F5-4` **Search, Status Filter & Backup:** Live search, stage filter, CSV export, JSON backup export & restore import.

---

## Explicitly Out of Scope

- Microservices / Kubernetes / Kafka / Elasticsearch.
- Google AdSense.
- Unauthorized scraping of Greenhouse/Lever/Ashby/LinkedIn/Indeed.
- Local LLMs or unredacted customer PII sent to free consumer AI APIs.
- Native mobile apps.
