# Changelog

All notable changes to ProofFit (`career-platform`) are documented here.

## [0.1.0] — 2026-12-24

Initial public release running live on Vercel (`https://prooffit.vercel.app`) with a portable Go + PostgreSQL 17 backend ready for scale-out.

### Hiring Teams & Recruiting Agencies
- **Bulk Resume Shortlister (`/employer/shortlist`):** Chunked upload queue up to **200 PDF/DOCX/TXT resumes**, hard must-have gates, Blind Screening toggle, verbatim resume proof quotes, score spread, duplicate detection, and CSV / white-label PDF dossier export.
- **Anti-AI-Spam & Clone Detector:** Deterministic checks for hidden zero-width Unicode characters, AI-cliché density, Claim-vs-Proof skill stuffing, and near-duplicate batch clones (`0–100` authenticity score).
- **Shareable Client Shortlist Pack (`/shortlist/share`):** Zero-DB encoded review links with Blind toggle, verification call questions, `Approve / Hold / Reject` client feedback copy, and subtle brand attribution.
- **Employer Suite (`/employer/*`):** Dashboard overview, Workspace Onboarding + DNS TXT verification, Direct-Apply Job Posting & Lifecycle Manager, Unified Applicant Inbox (scorecards, canned emails, retention purge), Client Folders, and Billing.

### Job Seekers & Original Career Tools
- **Live Job Index (`/jobs`):** **32,000+ live deduplicated jobs** (`29,000+` direct employer ATS across Greenhouse, SmartRecruiters, Ashby, and Lever, plus 6 remote partner feeds) packed into a build-time gzipped snapshot (**~330ms cold / ~25ms warm**, **~28 KB** list pages). Features clean auto-detected **`{Country} | Global`** switcher, optional worldwide remote toggle, server-backed pagination, lazy full-JD hydration, and client query caching. Optional `AdzunaSource` adapter activates automatically with free API keys.
- **Resume Studio (`/resume`) & Gallery (`/resume-examples`):** 56 distinct ATS-safe templates across 8 categories, A4/Letter canvas, live overflow guides, client-side DOCX & vector PDF export, Undo/Redo, named versions, and `?template=<id>` deep links.
- **ATS Checker (`/` & `/ats-checker/[role]`):** PDF/DOCX/TXT upload, general + targeted JD modes, 5-pillar weighted rubric, raw parse simulator, Claim-vs-Proof audit, and re-scan delta.
- **Evidence-Locked Tailorer (`/tailor`) & Cover Letter (`/cover-letter`):** Fact-linked bullet diffs using `[ADD METRIC]` instead of invented numbers, plus a zero-install Job Clipper bookmarklet (`?clipTitle=&clipText=`).
- **Interview Prep (`/interview`), Coach (`/coach`), & Tracker (`/tracker`):** Timer, browser voice dictation, STAR evaluator, Story Bank, configurable prompt-to-board Coach with 181 verified HTTPS resources, Kanban/table CRM, and Offer Comparison Calculator.
- **High-Intent Free SEO Tools:** India FY 25–26 New vs. Old CTC→In-Hand & Global Salary Calculator (`/salary-calculator`), LinkedIn Profile Auditor (`/linkedin-audit`), and **52 static SSG role pages** (`26` `/ats-checker/[role]` + `26` `/resume-screening/[role]`).

### Platform, Auth, Pricing & Design
- **UI & Audience Architecture:** Plus Jakarta Sans + JetBrains Mono design system, Day & Deep Obsidian Night modes (white `.resume-sheet` preserved), animated aurora hero, and sliding **`Hiring | Careers`** mode switcher.
- **Auth, Billing & Region Detection:** Argon2id auth, automatic geo/locale region detection (zero dropdown), Free vs. Paid entitlements across **7-Day Sprint, 90-Day Pass, Pro Monthly, and Lifetime Access (`$99` / `₹2,999`)**, HMAC webhook verification, and config-gated `GrowthSlot`.
- **Portable Backend & Ops:** Go API + Worker (`services/api`), squashed PostgreSQL 17 migrations, `deploy/Caddyfile`, `deploy/compose.prod.yml`, `scripts/backup-pg.sh`, Gitleaks CI, and daily opt-in snapshot refresh workflow.
- **SEO Fixes:** Auto-resolved production URLs (`VERCEL_PROJECT_PRODUCTION_URL`) and clean `sitemap.xml` (`66` indexable URLs, zero blocked `/employer/` entries).
