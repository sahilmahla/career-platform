# Current Status — `career-platform`

- **Last updated:** 2026-12-19
- **Stage:** Phase 0 — Product/business analysis & architecture complete (NO app code written yet)
- **Current branch / worktree:** `main` (local only; no GitHub repo created yet)
- **Production status:** Not deployed

## Completed
- Scaffolded `~/Developer/projects/career-platform` from `engineering-playbook/templates/project-template` with pre-commit Gitleaks hook.
- Completed live market/competitor/API/pricing research (Dec 2026).
- Written:
  - `docs/BUSINESS-ANALYSIS.md` — brutally honest answers to all 10 co-founder questions
  - `docs/ARCHITECTURE.md` — modular monolith design + brand-renameable structure
  - `docs/DATABASE-SCHEMA.md` — PostgreSQL schema with FTS, caching, evidence diff, usage ledger, and RLS checklist
  - `docs/ROADMAP.md` — sharp 7-day MVP vs cut list
  - `docs/DECISIONS.md` — ADR-0001..0004
  - `docs/RESOURCE-REGISTER.md` — verified cloud limits (`2026-12-19`)

## Known issues & decisions waiting on founder
1. Approve the **narrowed 7-day MVP** (cut AdSense, learning paths, live mock interviews, bulk ATS scraping).
2. Confirm **stack choice**: Next.js full-stack modular monolith (fastest 7-day ship) vs Go API + Next.js frontend.
3. Confirm **initial audience wedge** (e.g., tech/data/product remote + US/UK/CA/AU/IN vs broad non-tech).
4. Acknowledge the **customer PII / AI API rule**: free dev AI for coding & synthetic testing, commercial no-training API with hard spend cap before real users upload resumes.
5. Confirm whether to create the private GitHub repo (`career-platform`, easy to rename later).

## Next 3 useful tasks (after approval)
1. Initialize Day 1 Next.js + TypeScript + Tailwind + `src/config/brand.ts` + Supabase schema migration.
2. Create private GitHub repo & CI checks.
3. Build Day 2 Resume Upload + Editable Structured Profile.
