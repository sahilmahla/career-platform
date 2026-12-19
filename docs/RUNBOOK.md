# Runbook — `career-platform`

Operational guide for running, verifying, backing up, and rolling back `career-platform` (portable Go API + Worker + PostgreSQL 17 + Next.js web app).

## Owners & approvals
- **Production approval required from:** Repository owner (Sahil)

## Environments
| Env | URL | Deployment trigger |
|---|---|---|
| Development (Web) | `http://127.0.0.1:3000` | Local `npm run dev` or `docker compose` |
| Development (Go API) | `http://127.0.0.1:8080` | Local `go -C services/api run ./cmd/api --mode=api` |
| Staging | TODO (VPS / container host) | Merge to `main` after CI passes |
| Production | TODO (VPS / container host) | Manual approval gate |

## Local run commands
```bash
# 1. Start PostgreSQL 17 (optional profile when developing locally)
docker compose up -d db

# 2. Apply SQL migrations idempotently
DATABASE_URL="postgres://career:career@127.0.0.1:5432/career_platform?sslmode=disable" \
  go -C services/api run ./cmd/api --mode=migrate

# 3. Run Go API server (and optional async worker)
DATABASE_URL="..." go -C services/api run ./cmd/api --mode=api
DATABASE_URL="..." go -C services/api run ./cmd/api --mode=worker

# 4. Run Next.js web frontend
cd apps/web && npm run dev
```

## Health checks
```bash
curl -fsS http://127.0.0.1:8080/healthz
curl -fsS http://127.0.0.1:8080/readyz
curl -fsS http://127.0.0.1:3000/api/health
```

## Logs & monitoring
- **CI/CD:** GitHub Actions (`Gitleaks`, `Go API`, `Web` jobs)
- **API / Worker logs:** Structured JSON on `stdout` via Go `log/slog`
- **Ops console:** `/admin` (requires `DATABASE_URL` + allowlisted `ADMIN_EMAILS` session; surfaces `companies`, `jobs`, `background_jobs`, and `audit_logs`)
- **Errors:** Sentry (TODO — scrub PII before enabling)
- **Uptime:** Hosted uptime check against `/readyz` and `/` (TODO)

## Common failures
1. **Failed CI or deploy:** Inspect GitHub Actions job logs; confirm Environment secrets exist.
2. **Stuck CV batch in `/admin`:** Check `background_jobs` where `status = 'failed'`; inspect `last_error`, ensure `--mode=worker` is running, and re-queue once root cause is fixed.
3. **Database unreachable:** Verify PostgreSQL 17 process, firewall rules, and `DATABASE_URL` credentials; check `/readyz` (`dbConnected: true`).
4. **5xx spike after deploy:** Roll back immediately to the previous container image tag, then diagnose.

## Rollback procedure
1. **Application containers:** Redeploy the previous known-good image tag via container host / `docker compose`.
2. **Code history:** Revert the offending PR on `main` via GitHub (never force-push shared history).
3. **Database:** Never run ad-hoc destructive SQL; apply a forward-fix migration or restore from the latest verified backup.

## Backup & restore drill
```bash
# Daily encrypted dump (run via cron/systemd timer in production)
pg_dump --format=custom --no-owner "$DATABASE_URL" > "career_platform_$(date -u +%Y%m%d).dump"

# Restore drill into a clean temporary database
createdb career_restore_test
pg_restore --no-owner --dbname=career_restore_test career_platform_YYYYMMDD.dump
psql career_restore_test -c "select count(*) from companies; select count(*) from jobs;"
dropdb career_restore_test
```
- **Last restore test date:** Never yet (execute on staging DB before accepting paid data).

## Credential rotation
1. Generate a new secret/key at the provider (PostgreSQL password, R2 key, Paddle webhook secret).
2. Update runtime Environment secrets.
3. Restart API/Worker/Web and verify `/readyz`.
4. Revoke the old credential.
