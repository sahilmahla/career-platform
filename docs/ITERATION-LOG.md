# 20-Iteration Audit & Improvement Log

Summary of twenty concrete engineering, product, UX, SEO, mobile, privacy, and security iterations shipped across `apps/web` and `services/api`.

## Iterations 1–10 (PR #11)

| # | Area | Gap Identified | Improvement Shipped |
|---|---|---|---|
| **1** | Security & Resilience | `next.config.ts` sent no security headers; default Next.js 404/error screens broke brand polish. | Added `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, plus custom Editorial Utility `error.tsx` and `not-found.tsx`. |
| **2** | Honest Tailorer (`/tailor`) | View-only diffs couldn't be accepted, edited inline, or moved directly into Resume Studio. | Added per-bullet Accept/Original toggles, bulk Accept/Reset, inline metric editing, sample loader, clipboard copy, Roadmap gap link, and **1-click "Send to Resume Studio"** creating a new editable version. |
| **3** | Skill Roadmaps (`/roadmap`) | Required manual skill entry and lacked pacing estimates, study notes, or filtering. | Added **6 curated role tracks**, weekly hours-to-ready estimator, per-milestone study notes in `localStorage`, All/Remaining/Done filters, reset button, and JSON export. |
| **4** | Bulk Shortlister (`/employer/shortlist`) | No search, printable client report, inbox saving, or outreach draft actions. | Added batch search, **Save to Inbox**, **Print Report**, and canned **Interview Invite / Polite Update** `mailto:` drafts in the Evidence Drawer. |
| **5** | Applicant Inbox (`/employer/applicants`) | Route was a static placeholder until PostgreSQL was connected. | Built live `ApplicantInbox` component with stage KPIs, stage filters, search, inline stage updates, email links, delete, and CSV export (syncing seamlessly with saved shortlist batches). |
| **6** | Direct Job Posting (`/employer/post-job`) | Missing screening questions and preview of how candidates see the listing. | Added **knockout screening questions builder** (reduces automated spam), live listing card preview sidebar, and 1-click sample role loader. |
| **7** | Go Backend API (`services/api`) | Missing public job search and report endpoints plus cross-industry scorer tests. | Added `GET /v1/jobs` (GIN FTS), `POST /v1/jobs/{id}/report`, `openapi.yaml` v0.3.0, and `internal/scoring/corpus_test.go` covering Data, Product, and short/scanned PDFs. |
| **8** | SEO & Indexing | Only 8 role guides existed; `robots.ts` did not block `/admin` or `/employer/`. | Expanded `ROLE_SEO_GUIDES` to **14 global white-collar roles** generating **28 static SSG role pages** (`/ats-checker/[role]` + `/resume-screening/[role]`), updated `sitemap.xml`, and hardened `robots.ts`. |
| **9** | Navigation & Accessibility | No fast keyboard jump across 40+ routes and no skip-to-content link. | Added global **`Cmd+K` / `Ctrl+K` Command Palette** (`CommandPalette.tsx`) and accessible `Skip to content` landmark in `layout.tsx`. |
| **10** | Docs & Verification | Status, README, OpenAPI, and test coverage needed final sync. | Synced `README.md`, `TASKS.md`, `docs/CURRENT-STATUS.md`, and this log; ran full Go `-race` tests, web typecheck/tests/build, security scan, route smoke checks, and Chromium screenshots. |

## Iterations 11–20 (PR #12 — Deep Whole-Project Audit)

| # | Area | Gap Identified | Improvement Shipped |
|---|---|---|---|
| **11** | SQL, RBAC & Dependency Audit | Three live-PostgreSQL mismatches between Next.js API routes and `0001_schema.sql`; needed prod dependency check. | Ran `npm audit --omit=dev` (0 vulnerabilities). Fixed `shortlist_batches` insert (`candidate_count` → `total_files, processed_files, status`), added missing `company_members` `'owner'` row in `employer/jobs/route.ts`, and populated `company_id` on `job_applicants` insert in `jobs/[id]/apply/route.ts`. |
| **12** | B2B Claim-vs-Proof & Client Briefs | Shortlist table lacked resume integrity checks, shareable Markdown summary, and recruiter attestation. | Wired `claimedNotProven` via `runAtsAuditV2` in `modules/shortlist/engine.ts`, added warning badge & Integrity Signal box in Evidence Drawer, **Copy Client Brief** (Markdown respecting blind mode), and hiring-purpose attestation checkbox in `EmployerShortlister.tsx`. |
| **13** | Candidate ↔ Employer Loop | Direct job applications required no privacy consent and did not appear in `/tracker`. | Added required privacy consent checkbox and auto-recording into `cp_local_applications` inside `DirectApplyForm.tsx`. |
| **14** | Resume Studio Editing UX | No undo/redo history, role reordering, or per-bullet inline writing hints. | Added 25-step Undo/Redo stack (`↶`/`↷`), `↑`/`↓` experience reordering, and inline passive-verb / missing-metric hints beneath each bullet in `ResumeStudio.tsx`. |
| **15** | ATS Taxonomy & Cliché Detection | Go and web scorers skewed toward software roles and missed filler clichés. | Expanded `services/api/internal/scoring/scoring.go` with 40+ cross-industry skills (Data/ML, Security/Infra, Product, Design, Marketing, Sales, Finance, HR, Ops); expanded multi-word skills and added `CLICHE_PHRASES` detector in `modules/ats/analyzer.ts`. |
| **16** | Job Board Save & Compare | Candidates couldn't save jobs straight to `/tracker` or compare two postings side by side. | Added **Save to Tracker** button (`cp_local_applications`) and a side-by-side 2-role comparison panel in `JobsBoard.tsx`. |
| **17** | Go SSRF Guard & Request Logging | Future outbound liveness checks lacked SSRF protection; HTTP API lacked structured request logs. | Created `internal/jobs/liveness.go` + `liveness_test.go` (`ValidateExternalFetchURL` blocking loopback, RFC1918, link-local `169.254.x`, `.internal`/`.local`, non-HTTP schemes) and added JSON `requestLogMiddleware` (`request_id`, `method`, `path`, `status`, `duration_ms`) in `internal/httpapi/server.go`. |
| **18** | Mobile `390×844` Responsive Audit | `/resume` overflowed horizontally (`sw=686` on a `390px` viewport). | Fixed `ResumeStudio.tsx` with `min-w-0` on split grid/columns, `p-2.5 sm:p-5` preview padding, and `0.36` min auto-fit zoom; re-verified `cw=390 sw=390 overflow=false` across 9 routes via headless Chromium CDP. |
| **19** | GDPR / DPDP Portability & Consent | Candidates lacked a single portable export of local workspace data. | Added **Export JSON** bundle download in `AccountPanel.tsx` exporting resumes, drafts, applications, story bank, readiness, roadmap, notes, and employer inbox, paired with hiring-purpose attestation & apply-form consent. |
| **20** | Docs Sync & Verification | Docs needed final sync covering all 20 iterations and new security/mobile fixes. | Updated `ITERATION-LOG.md`, `CURRENT-STATUS.md`, `TASKS.md`, and `README.md`; verified Go `-race` tests, web check (16/16 tests, 67/67 static pages), mobile CDP sweep, security scan, and PR #12 CI checks. |

## Production Hardening Wave (`W1`–`W6`, PR #14)

| # | Area | Gap Identified | Improvement Shipped |
|---|---|---|---|
| **W1** | Rate Limiter Memory Safety (`services/api`) | `auth.RateLimiter` never evicted expired IP buckets (unbounded RAM growth under churn). | Added periodic sweep & hard `maxBuckets = 10000` cap in `internal/auth/auth.go` + eviction unit test. |
| **W2** | Go API Efficiency, SSRF & B2B Lifecycle | Missing gzip, cache headers, batch caps, redirect-safe SSRF runner, public company API, dashboard KPIs, and job status transitions. | Added `middleware.Compress(5)`, `Cache-Control` on `/v1/pricing` & `/v1/jobs`, 30-file / 100-sync / 200-async caps, `status='live'` filter, `CheckJobURLAlive` (SSRF-revalidated redirects + `Range` GET fallback + tests), `GET /v1/companies/{slug}/public`, `GET /v1/companies/{id}/overview`, `PATCH /v1/companies/{id}/jobs/{jobId}`, cross-industry `fixtures_test.go`, and `openapi.yaml` v0.4.0. |
| **W3** | B2B Dashboard, Onboarding & Batch Insights | Missing `/employer` dashboard, `/employer/onboarding` workspace setup, duplicate detection, and score distribution view. | Built `EmployerDashboard` (`/employer`), `EmployerOnboarding` (`/employer/onboarding` with DNS TXT & RBAC matrix), updated `EmployerShell` & `CommandPalette`, and added duplicate detection + score spread strip in `EmployerShortlister`. |
| **W4** | B2C Efficiency, Limits, Cover Note & SEO | Public Next.js POST routes lacked rate limiting; missing `JobPosting` JSON-LD, RSS feed, Honest Cover Note, and SkillMap continuation CTA. | Added bounded `lib/rate-limit.ts` + test wired into `/api/ats/analyze`, `/api/employer/shortlist`, `/api/auth/login`, `/api/auth/register`; `GET /api/jobs/feed.xml` (cached RSS 2.0); `JobPosting` JSON-LD on live direct `/jobs/[id]` pages; `compress: true`; deterministic **Honest Cover Note** draft in `TailorWorkspace`; and **Continue next topic** CTA in `SkillMap`. |
| **W5** | Containers & Single-Command Verification | `compose.yml` lacked memory caps & API healthcheck; Dockerfiles lacked `HEALTHCHECK`; no one-command CI-parity script. | Added `mem_limit` (`512m` DB / `256m` API & worker), `restart: unless-stopped` on full profile, `HEALTHCHECK` in `Dockerfile` & `Dockerfile.api`, and `scripts/verify-all.sh` (ShellCheck-clean). |
| **W6** | End-to-End Verification & Docs Sync | Needed full verification sweep and synced docs after hardening wave. | Verified `scripts/verify-all.sh` (Go `-race`, 22/22 web tests, 70/70 static pages, Gitleaks, ShellCheck), desktop/mobile CDP sweep (`0` overflow, `0` console exceptions), RSS HTTP headers, visual screenshots, and PR #14 CI. |

## Deep Feature & Scale Waves (`A`–`E`, PRs #15–#18)

| Wave | PR | Area | Improvement Shipped |
|---|---|---|---|
| **A** | #15 | SkillMap 10-Track Expansion (`/skillmap`) | Expanded from 8 uneven tracks (74 topics) to **10 balanced blueprints (117 topics, 41 phases)** with `>= 10` topics each: added **Cloud / Solutions Architect** (10) and **QA / SDET** (10); deepened Frontend (`8→12`), Full-Stack (`8→12`), Data Eng (`6→11`), Security (`5→10`), and Product Manager (`5→10`). Crisp 2×5 grid + updated `catalog.test.ts`. |
| **B** | #16 | B2B Operations (`/employer/jobs` & Inbox v2) | Built `EmployerJobsManager` (`/employer/jobs` with Live/Paused/Closed toggles, share links, applicant counts, sync from `PostJobForm`) and upgraded `ApplicantInbox` v2 (bulk stage moves, slide-over 1–5 scorecard drawer with decision chips, canned email templates, GDPR retention badge + one-click purge). |
| **C** | #17 | Go Backend Engines (`services/api`, `openapi.yaml` v0.5.0) | Added `internal/tailoring` + `POST /v1/tailor` (evidence-locked, zero invented numbers), opt-in **Greenhouse / Lever / Ashby** public ATS JSON adapters (`internal/jobs/ats_sync.go` with SSRF checks & tests), fixed `ClassifyCategory` for Go/infra/security roles, added GDPR `retention_cleanup` worker, and `GET /v1/companies/{id}/audit-logs`. |
| **D** | #18 | B2C Offer Compare, Goal Meter & Job Alerts | Built `OfferComparePanel` + `offer-math.ts` (+ test) comparing Year-1, ongoing, net-after-commute, and effective hourly rate inside `/tracker`; added Weekly Application Goal Meter; added `JobAlertsManager` with RSS link inside `/jobs`; wired `cp_offer_compare` and `cp_job_alerts` into GDPR export bundle. |
| **E** | #18 | Full 22-Route Audit & Docs Sync | Audited all **22** core B2C, B2B, SEO, settings, and legal routes via headless Chromium CDP at `1440×900` and `390×844` (**0 issues, 0 overflow, 0 console exceptions**); inspected SkillMap, `/employer/jobs`, and Offer Compare screenshots; synced `ITERATION-LOG.md`, `CURRENT-STATUS.md`, `TASKS.md`, and `README.md`. |

## Remaining Live-Environment Prerequisites
These items require external credentials or infrastructure and cannot be completed offline:
1. Final brand name & domain (`apps/web/src/config/brand.ts`).
2. Running PostgreSQL 17 `DATABASE_URL` + applying `0001_schema.sql` & `0002_seed_reference.sql`.
3. Private S3-compatible bucket (e.g., Cloudflare R2) for uploaded CV binaries.
4. Merchant-of-Record (Paddle / Lemon Squeezy) live price IDs & webhook secret.
5. Transactional email provider (DKIM/SPF/DMARC) for verification, alerts, and candidate replies.
6. Legal review of `/privacy`, `/terms`, and B2B DPA template; hosting deployment + first backup restore test.
