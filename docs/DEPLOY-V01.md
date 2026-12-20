# v0.1 Deployment Guide

Two supported paths depending on whether you are sharing a quick demo or launching commercially.

---

## Option A — 2-Minute Demo on Vercel (`apps/web` only)

Best for sharing the live demo with friends immediately ($0, zero env vars required).

1. Go to [vercel.com/new](https://vercel.com/new) and import `sahilmahla/career-platform`.
2. Set **Root Directory** to `apps/web`.
3. Keep **Framework Preset** as `Next.js` (reads `apps/web/vercel.json` automatically).
4. Optional env vars:
   - `NEXT_PUBLIC_APP_URL` = your `https://<project>.vercel.app` URL
   - `NEXT_PUBLIC_BRAND_NAME` = display name (defaults to `ProofFit`)
5. Click **Deploy**.

### Demo mode notes
- Automatic region detection works via Vercel's `x-vercel-ip-country` header.
- Day & Night mode, ATS Checker (PDF/DOCX/TXT parsed in memory), 56-template Resume Studio, Tailor, Interview, Coach (+ 181 verified resources), Tracker, and D2C Free/Paid preview gating all work with zero database.
- Keep `/employer/shortlist` demo uploads under **4 MB total** (Vercel's serverless request limit).
- Without `DATABASE_URL`, accounts and saved state stay per-browser (`localStorage`).
- Vercel Hobby is non-commercial — move to Option B before accepting real payments.

---

## Option B — Full v0.1 Production on One VPS (Docker Compose + Caddy)

Zero vendor lock-in. Runs `web` + `api` + `worker` + PostgreSQL 17 + automatic HTTPS via Caddy.

### 1. Provision & point DNS
- Any Linux VPS with >= 2 vCPU / 2–4 GB RAM (e.g., Hetzner CX22/CAX11 or Oracle Cloud Always Free Ampere VM).
- Point DNS `A`/`AAAA` records through Cloudflare for:
  - `yourdomain.com` → VPS IP
  - `api.yourdomain.com` → VPS IP
  *(Proxying through Cloudflare automatically adds `CF-IPCountry` for `/api/region`.)*

### 2. Configure environment
```bash
git clone git@github.com:sahilmahla/career-platform.git
cd career-platform
cp .env.example .env
# Edit .env: set strong POSTGRES_PASSWORD, NEXT_PUBLIC_APP_URL, S3/R2, BILLING_*, etc.
# Edit deploy/Caddyfile: replace example.com with your domain.
```

### 3. Boot & run migrations
```bash
sudo docker compose -f deploy/compose.prod.yml --env-file .env up -d --build
sudo docker compose -f deploy/compose.prod.yml --env-file .env run --rm api --mode=migrate
```

### 4. Verify live health
```bash
curl -fsS https://yourdomain.com/api/health
curl -fsS https://api.yourdomain.com/healthz
curl -fsS https://yourdomain.com/api/region
```

### 5. Billing webhook setup
Point your Paddle / Lemon Squeezy webhook to:
- `https://yourdomain.com/api/billing/webhook` (D2C web webhook, header `x-billing-signature` HMAC-SHA256 using `BILLING_WEBHOOK_SECRET`)

### 6. Backups & restore drill
```bash
chmod +x scripts/backup-pg.sh
DATABASE_URL="postgres://..." ./scripts/backup-pg.sh /var/backups/career-platform
```
Always test restoring into a scratch database once before relying on backups.

---

## Pre-launch checklist (public commercial v0.1)
- [ ] Final brand name & domain set (`apps/web/src/config/brand.ts` + `NEXT_PUBLIC_APP_URL`)
- [ ] `DATABASE_URL` connected & migrations applied (local preview mode auto-disables)
- [ ] Private Cloudflare R2 bucket configured for PDF/DOCX binaries
- [ ] Billing provider products created matching `docs/PRICING-BENCHMARK.md`
- [ ] Transactional email configured (SPF, DKIM, DMARC)
- [ ] Backup restore drill passed once
- [ ] Legal review of `/privacy`, `/terms`, and support email
