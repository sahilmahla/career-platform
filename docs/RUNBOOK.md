# Runbook — career-platform

Operational guide for running, verifying, recovering, and rolling back career-platform.

## Owners & approvals
- **Production approval required from:** Repository owner (Sahil)

## Environments
| Env | URL | Deployment trigger |
|---|---|---|
| Development | `http://127.0.0.1:8080` | Local |
| Staging | TODO | Merge to `main` (after CI) |
| Production | TODO | Manual approval gate |

## Health checks
```bash
curl -fsS https://STAGING_URL/health
```

## Logs & monitoring
- **CI/CD:** GitHub Actions tab
- **Edge / API logs:** Cloudflare dashboard (when deployed)
- **Database logs:** Supabase dashboard (when deployed)
- **Errors:** Sentry (when configured)
- **Uptime:** TODO

## Common failures
1. **Failed deployment:** Inspect GitHub Actions job logs; verify Environment secrets exist.
2. **Database unreachable / paused (Supabase free tier):** Check Supabase project status and unpause if inactive.
3. **5xx spike after deploy:** Roll back immediately, then investigate.

## Rollback procedure
1. **Cloudflare Pages/Workers:** Re-deploy the last known good commit or use dashboard rollback.
2. **Application code:** Revert the offending commit via PR on `main` (do not force-push shared history).
3. **Database:** Do not run ad-hoc destructive SQL; apply a forward-fix migration or restore from tested backup.

## Backup & restore
- **Database backup method:** TODO
- **Last restore test date:** Never yet (test before relying on it!)

## Credential rotation
1. Generate new credential at provider.
2. Update GitHub Environment secret (and local `.env` if dev).
3. Redeploy and verify `/health`.
4. Revoke old credential.
