# Current Status — `career-platform`

- **Last updated:** 2026-12-19
- **Branch / Commit:** `main` (`origin/main` synced after PR #3 squash-merge)
- **Open PRs:** None
- **Repository:** `https://github.com/sahilmahla/career-platform` (private)
- **Production status:** Not deployed

## Completed & Merged on `main`
- **Playbook & OS (`~/Developer/engineering-playbook`):** Complete through Phases 1–11, PR #1 merged, CI green.
- **Portable Architecture:** Pure PostgreSQL schema (`database/migrations/0001_init.sql`), `scripts/migrate.mjs`, lazy `pg` pool, self-owned `scrypt` + DB session auth, single-file branding (`src/config/brand.ts`), `local` + S3 storage boundary, `Dockerfile`, `compose.yml`, `.github/workflows/ci.yml`, `.github/workflows/sync-jobs.yml.example`.
- **ATS Analyzer & Homepage (`/`):** Drag-and-drop PDF/DOCX/TXT upload (magic-byte validated, `<= 5 MB`), paste fallback, radial SVG score gauge, 4-bucket transparent breakdown, matched/missing keywords, pricing toggle (Global USD / India PPP INR), FAQs, JSON-LD.
- **SEO Infrastructure:** `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/opengraph-image`, and 8 curated role pages (`/ats-checker/[role]`).
- **Job Board (`/jobs`):** Compliant adapters (`Remotive`, `Arbeitnow`, optional `USAJOBS`), dedup/expiry pipeline, Postgres FTS + cached live fallback, resume-to-job % match ranking.
- **Resume Studio (`/resume`):** PDF/DOCX/TXT import, live editor, 3 ATS-safe single-column templates (`Classic Serif`, `Modern Slate`, `Executive Minimal`), real downloadable `.DOCX` export + selectable-text PDF print export.
- **Tailorer (`/tailor`):** Evidence-locked bullet diffs (`sourceFactId`, `[ADD METRIC]`, zero fabricated stats) + honest gap checklist.
- **Interview Prep (`/interview`):** Job-specific technical, gap, architecture, and behavioral questions + STAR answer evaluator.
- **Learning Roadmaps (`/roadmap`):** Beginner/Intermediate/Advanced milestones, official free resources, portfolio project ideas, local progress tracking.
- **Tracker & Account (`/tracker`, `/settings`, `/privacy`, `/terms`):** CRUD against PostgreSQL when signed in, browser-local fallback offline, CSV export, one-click account/data deletion.

## Verified Checks (last run before wrap-up)
- `npm audit --omit=dev`: `0 vulnerabilities`
- `npm run typecheck`: passed
- `npm test`: `13/13` passed
- `npm run build`: passed (39/39 static pages generated)
- `security-scan.sh`: passed (Gitleaks clean)
- GitHub Actions CI on PR #3: both `Secret scan (Gitleaks)` and `Web (typecheck, test, build)` passed.

## Known Gaps / Feedback to Address Next Session
1. **UI / visual polish:** Owner is still not satisfied with the overall look & feel — capture exact reference sites, color/theme preference (dark vs light), and specific page complaints before doing the next redesign pass.
2. **`/tailor` UX:** Still uses a plain textarea; add drag-and-drop PDF/DOCX upload matching `/` and `/resume`.
3. **`/jobs` UX:** Replace `"Loading listings..."` text with clean skeleton cards.
4. **Output depth:** Currently running in deterministic zero-cost mode (`AI_PROVIDER=none`); connecting a commercial zero-training model API (with PII redaction + spend cap) will significantly improve rewrite/feedback quality once ready.
5. **Database & Deployment:** Connect a live `DATABASE_URL`, run `npm run db:migrate`, test auth/tracker persistence end-to-end, and review `/privacy` & `/terms` legally before paid launch.

## Next 3 Useful Tasks
1. Collect owner's visual reference & exact page feedback, then polish UI/UX on a fresh feature branch.
2. Add PDF/DOCX upload to `/tailor` + skeleton loaders to `/jobs` + audit `/interview` and `/roadmap` visually.
3. Connect PostgreSQL (`compose.yml` or Neon/Supabase), run migrations, and verify full signup → save resume → track application flow end-to-end.
