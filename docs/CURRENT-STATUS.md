# Current Status — `career-platform`

- **Last updated:** 2026-12-20
- **Branch:** `feature/employer-ats-b2b` (PR open against `main`)
- **Repository:** `https://github.com/sahilmahla/career-platform` (private)
- **Production status:** Not deployed

## Completed
- **Two-Sided B2B Platform (`docs/B2B-STRATEGY.md`, `database/migrations/0002_employer_b2b.sql`):**
  - Companies, `company_members`, direct-apply job extensions, `shortlist_batches`, and `job_applicants` pipeline tables (100% standard PostgreSQL).
  - Deterministic evidence-first candidate ranking engine (`src/modules/shortlist/engine.ts`) with must-have hard gates, verified resume evidence quotes, and verdict tiers (`strong_shortlist | review | hold`).
  - `/for-employers` landing page (`$0` Pilot / `$99` Direct Job / `$249/mo` HR Growth + India PPP).
  - `/employer/shortlist` bulk PDF/DOCX screening tool (up to 30 resumes/batch, 1-click 5-candidate demo, expandable evidence drawer, stage selector, recruiter notes, CSV export).
  - `/employer/post-job` native direct-apply job posting flow.
  - `/jobs/[id]` full on-platform job detail page + `DirectApplyForm` (no silent bounce to rival job boards; external partner feeds transparently labeled).
  - `/jobs` upgraded with loading skeletons and detail-page routing; `/tailor` upgraded with direct PDF/DOCX upload.
- **Core Candidate Platform (merged earlier in PR #3):**
  - Drag-and-drop PDF/DOCX ATS checker (`/`), 8 curated SEO role pages (`/ats-checker/[role]`), `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/opengraph-image`, Resume Studio (`/resume` with 3 templates + real DOCX export), `/interview`, `/roadmap`, `/tracker`, `/settings`, `/privacy`, `/terms`.

## Verified Checks
- `npm run typecheck`: passed
- `npm test`: `14/14` passed
- `npm run build`: passed (44/44 static routes generated)
- `security-scan.sh`: passed (Gitleaks clean)
- Live standalone HTTP + multi-file batch smoke test (DOCX + TXT uploaded to `/api/employer/shortlist`): `Priya Nair` `87/100` (`strong_shortlist`), `Jamie Retail` `4/100` (`hold`).
- Visually inspected rendered screenshots of `/for-employers` and `/employer/shortlist`.

## Next Steps Before Launch
1. Merge the B2B PR once CI checks pass.
2. Connect live PostgreSQL (`DATABASE_URL`), run both migrations (`0001_init.sql` & `0002_employer_b2b.sql`), and test live `post-job -> direct apply -> HR shortlist pipeline` persistence.
3. Wire payment provider (Paddle / Lemon Squeezy) for `$99` direct job posts and `$249/mo` HR Growth plans.
4. Pick final brand name/domain (`src/config/brand.ts`) and run legal review on `/privacy` and `/terms`.
