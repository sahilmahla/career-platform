# Current Status — `career-platform`

- **Last updated:** 2026-12-20
- **Stage:** Master Architecture (`docs/SAD.md`) & Phased Plan (`TASKS.md`) completed on top of merged working prototype
- **Repository:** `https://github.com/sahilmahla/career-platform` (private)
- **Production status:** Not deployed

## Completed
- **[docs/SAD.md](SAD.md) v1.0:** Complete end-to-end Software Architecture Document covering:
  - Honest Supabase verdict → **Go modular monolith API + Worker (`services/api`) + plain PostgreSQL 17 + `SKIP LOCKED` queue** (zero Supabase lock-in).
  - Full B2C (job discovery, direct apply, ATS, studio, tailor, interview, roadmap, tracker) + B2B (companies, RBAC, direct jobs, async bulk CV shortlisting, scorecards, blind screening) + Admin ops.
  - Region-wise pricing & PPP matrix (`US`, `UK`, `EU`, `CA`, `AU`, `IN`, `ROW`) for both B2C & B2B via Merchant of Record.
  - **Editorial Utility** human-crafted UI/UX design system (explicitly banning generic glowing/bubbly template patterns).
  - Security, privacy, GDPR/UK GDPR/DPDP/CCPA compliance, SEO architecture, deployment topology, SLOs, and stage-by-stage cost projections.
- **[TASKS.md](../TASKS.md):** Extensive Phases 0–9 master execution plan with concrete acceptance criteria.
- Existing merged prototype on `main` (PR #3 & PR #4): working Next.js app covering `/`, `/jobs`, `/jobs/[id]`, `/resume`, `/tailor`, `/interview`, `/roadmap`, `/tracker`, `/for-employers`, `/employer/shortlist`, `/employer/post-job`, `/ats-checker/[role]`, and migrations `0001_init.sql` + `0002_employer_b2b.sql`.

## Open Decisions Before Starting Phase 1 (`services/api` + UI Rebuild)
1. Confirm final **brand name & domain** (or keep working name temporarily).
2. Confirm **Go API + Worker (`services/api`) + PostgreSQL 17** backend rebuild.
3. Confirm **Editorial Utility** accent choice (`#163A2E` forest ink vs `#1E3A5F` deep ink blue).
4. Confirm Merchant of Record (`Paddle` vs `Lemon Squeezy`).

## Next 3 Useful Tasks (per `TASKS.md`)
1. `P1-1`–`P1-4`: Scaffold `services/api` (Go + `pgx/v5`), migrations `0003..0007`, `argon2id` session auth, and `SKIP LOCKED` worker queue.
2. `P2-1`–`P2-4`: Rebuild `apps/web` design system (Editorial Utility tokens, `Instrument Serif` + `IBM Plex Sans`/`Mono`, new `/` and B2B HR console shell).
3. `P3-1`–`P3-3`: Build curated 1,000+ skill taxonomy + v2 weighted evidence scorer + Go PDF/DOCX extraction.
