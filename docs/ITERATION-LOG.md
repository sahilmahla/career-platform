# 10-Iteration Audit & Improvement Log

Summary of ten concrete engineering, product, UX, SEO, and security iterations shipped across `apps/web` and `services/api`.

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

## Remaining Live-Environment Prerequisites
These items require external credentials or infrastructure and cannot be completed offline:
1. Final brand name & domain (`apps/web/src/config/brand.ts`).
2. Running PostgreSQL 17 `DATABASE_URL` + applying `0001_schema.sql` & `0002_seed_reference.sql`.
3. Private S3-compatible bucket (e.g., Cloudflare R2) for uploaded CV binaries.
4. Merchant-of-Record (Paddle / Lemon Squeezy) live price IDs & webhook secret.
5. Transactional email provider (DKIM/SPF/DMARC) for verification, alerts, and candidate replies.
6. Legal review of `/privacy`, `/terms`, and B2B DPA template; hosting deployment + first backup restore test.
