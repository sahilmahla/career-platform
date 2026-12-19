# career-platform — Agent Operating Instructions

Follow the central Engineering Playbook at `~/Developer/engineering-playbook/AGENTS.md` and the policies in that repository alongside these project-specific rules.

## Purpose
<!-- One or two sentences describing what career-platform does and who uses it. -->

## Technology stack
- Backend: <!-- e.g. Go / Python (uv) / Cloudflare Workers / N/A -->
- Frontend: <!-- e.g. TypeScript / HTML / N/A -->
- Database: <!-- e.g. Supabase PostgreSQL / SQLite / N/A -->
- Infrastructure: <!-- e.g. OpenTofu / Cloudflare Pages / N/A -->

## Before starting any task
Read when present:
1. `README.md`
2. `docs/CURRENT-STATUS.md`
3. `docs/ARCHITECTURE.md`
4. `docs/DECISIONS.md`
5. `TASKS.md`
6. Relevant skill in `~/Developer/engineering-playbook/skills/<name>/SKILL.md`

Inspect `git status`, current branch, existing tests, and relevant code first.

## Development commands
- Setup: `cd apps/web && npm install`
- Run locally: `cd apps/web && npm run dev`
- Typecheck: `cd apps/web && npm run typecheck`
- Unit tests: `cd apps/web && npm test`
- Build: `cd apps/web && npm run build`
- Full check: `cd apps/web && npm run check`
- Secret scan: `~/Developer/shared/scripts/security-scan.sh`

## Ownership & boundaries
- Do not edit files outside your assigned task or another agent's worktree.
- Do not modify `database/migrations/` that have already been applied in staging/production.
- Do not change public API contracts without updating `docs/API.md` and getting approval.

## Non-negotiable rules
- Zero paid AI spend during **development/coding**; synthetic data only with free LLMs. For **production customer resumes (PII)**, use PII redaction + a commercial no-training API with a hard spend cap (see `docs/BUSINESS-ANALYSIS.md`).
- Keep ALL user-facing brand strings (name, domain, email, tagline) in `src/config/brand.ts` so renaming is trivial.
- Zero unauthorized job scraping — only legally permitted sources behind the `JobSource` adapter (`docs/DECISIONS.md` ADR-0003).
- Evidence-locked AI only: never invent resume achievements or metrics; emit `[ADD METRIC]`.
- Zero secrets in Git: keep `.env` ignored; update `.env.example` with placeholder names only.
- Never commit directly to `main` once application development begins; use a feature branch or isolated Git worktree.
- Never run destructive database migrations, `tofu apply`, `tofu destroy`, or production deployments without explicit human approval.
- Never claim a test passed unless you actually ran it.

## Before pausing or finishing
Update `docs/CURRENT-STATUS.md` (and `TASKS.md` if used) with:
- Completed work and files changed
- Current branch / worktree
- Exact commands run and actual results
- Known issues / blockers / decisions made
- Next three useful tasks
