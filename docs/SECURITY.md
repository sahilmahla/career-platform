# Security — career-platform

## Data classification
- **Public:** TODO
- **Internal / Auth required:** TODO
- **Sensitive / PII:** TODO (never submit to external AI providers)

## Authentication & authorization
- Mechanism: TODO
- Session / token expiry: TODO
- Role / ownership checks: TODO

## Secrets inventory (names only — never values!)
| Name | Environment | Stored in | Rotation note |
|---|---|---|---|
| `DATABASE_URL` | dev / staging / prod | `.env` / GitHub Env Secrets | Rotate on suspected leak |

## Controls checklist
- [ ] `.env` ignored by Git; `.env.example` has placeholders only
- [ ] Gitleaks passes in CI and locally
- [ ] Input validation at API boundaries
- [ ] Parameterized queries / ORM (no SQL string concatenation)
- [ ] Dependabot enabled
- [ ] Least-privilege tokens / OIDC where supported
- [ ] No secrets or PII in logs
