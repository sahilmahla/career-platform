# Project Resource Register — career-platform

Verify live free-tier limits, card requirements, and retention/pause policies before staging or launch.

| Service | Purpose | Plan | Limit verified | Card required? | Cost risk | Backup / Exit plan |
|---|---|---|---|---|---|---|
| GitHub | Source, Issues, Actions CI | Free | 2026-12-19 | No | Low | Local Git mirrors |
| Cloudflare | DNS / Pages / Workers | Free | 2026-12-19 | Check live | Medium | Portable build artifacts |
| Supabase | PostgreSQL / Auth | Free | 2026-12-19 | Check live | Medium | `pg_dump` exports + schema in Git |
| AI coding agent | Assistance (no paid API) | Free | 2026-12-19 | No | Quota | Stop when quota hits |

## Hard checks before launch
- [ ] Overages / pay-as-you-go disabled
- [ ] Free-tier limits checked on provider pricing page on launch date
- [ ] Pause/inactivity policy documented in `docs/RUNBOOK.md`
- [ ] No customer/confidential data sent to unapproved AI providers
