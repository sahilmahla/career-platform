# career-platform (Working Name)

Evidence-first AI job search, explainable ATS analyzer, and honest resume-tailoring platform.
*(Working name kept in a single brand config module so renaming once a domain is picked takes minutes.)*

## Stage

**Core MVP built and tested** (portable modular monolith — runs locally with zero external keys, connects cleanly to any PostgreSQL host via `DATABASE_URL`).

## Quick start (local)

```bash
cd apps/web
npm install
npm run dev
# Open http://127.0.0.1:3000
```

Routes:
- `/` — Free ATS match checker (no signup)
- `/jobs` — Compliant remote & public job board (Remotive, Arbeitnow, optional USAJOBS)
- `/resume` — Upload PDF/DOCX/TXT, edit, switch templates, export ATS-safe PDF
- `/tailor` — Evidence-locked side-by-side bullet diff & honest gap checklist
- `/tracker` — Application tracker with CSV export (local or PostgreSQL-synced)
- `/settings` — Portable accounts & one-click account/data deletion

Optional PostgreSQL setup:

```bash
sudo docker compose up -d
DATABASE_URL=postgres://app:changeme-local-only@127.0.0.1:5432/career_platform npm --prefix apps/web run db:migrate
```

Verification:

```bash
cd apps/web && npm run check
```

## Documentation

- **[Software Architecture Document (SAD)](docs/SAD.md)** — **master blueprint** (B2C + B2B, Go backend verdict vs Supabase, async queue, region-wise pricing, Editorial Utility UI/UX design system, security, SEO, scaling, costs)
- **[Master Execution Plan (TASKS.md)](TASKS.md)** — phased, acceptance-criteria-driven build plan
- [B2B Strategy](docs/B2B-STRATEGY.md) — unit economics & employer acquisition
- [Business & Product Analysis](docs/BUSINESS-ANALYSIS.md) — market, competitors, legal job APIs, and revenue math
- [Current Status](docs/CURRENT-STATUS.md) — live snapshot & next steps
- [Architecture](docs/ARCHITECTURE.md) — current prototype layout (superseded by `docs/SAD.md` for target architecture)
- [Database Schema](docs/DATABASE-SCHEMA.md) — PostgreSQL baseline schema
- [Roadmap](docs/ROADMAP.md) · [Decisions](docs/DECISIONS.md) · [Resource Register](docs/RESOURCE-REGISTER.md)
- [Security](docs/SECURITY.md) · [Runbook](docs/RUNBOOK.md) · [Incidents](docs/INCIDENTS.md)

## Workflow

- **Tasks & issues:** GitHub Issues and Milestones once the repo is pushed.
- **Branches:** One branch or Git worktree per independent task.
- **Operating rules:** See `AGENTS.md` and `~/Developer/engineering-playbook/`.
