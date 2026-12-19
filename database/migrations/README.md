# Database Migrations

Store ordered, immutable SQL migrations here (e.g. `0001_init.sql`, `0002_add_users.sql`).

## Rules
- Never edit a migration that has already been applied to staging or production.
- Add a new forward migration instead.
- Treat drops, renames, and column type changes as destructive — require explicit human approval.
- Use expand-and-contract patterns for breaking schema changes (add nullable -> backfill -> enforce -> drop old in a later release).
- Test migrations locally or in staging before production.
- Document rollback / recovery steps in `docs/RUNBOOK.md`.
