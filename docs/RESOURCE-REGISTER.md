# Project Resource Register — `career-platform`

Live-verified baseline limits as of `2026-12-19`. Recheck pricing pages before production launch.

| Service | Purpose | Plan | Key limits verified | Card / Pay-as-you-go risk | Cost risk | Backup / Exit plan |
|---|---|---|---|---|---|---|
| GitHub | Source, Issues, Actions CI, Cron ingest | Free | Keep Actions spending limit at `$0` | No card needed | Low | Local Git mirror |
| Cloudflare Pages | Frontend hosting | Free | Unlimited static requests, 500 builds/mo | Commercial use allowed | Low | Standard Next.js build |
| Cloudflare Workers | Serverless/SSR/API | Free -> Paid ($5/mo) | Free: 100k req/day, 10 ms CPU; Paid: 10M req/mo | Upgrade only at traffic | Low–Med | Portable Node/Docker deploy |
| Cloudflare R2 | Resume & PDF object storage | Free | 10 GB-mo, 1M Class A, 10M Class B, `$0` egress; overage `$0.0185/GB-mo` | Card may be required for R2 enablement — check live | Low | S3-compatible (portable) |
| Supabase | PostgreSQL + Auth + FTS | Free -> Pro ($25/mo) | Free: 500 MB DB, 50k MAU, 5 GB egress, **pauses after 1 wk idle**, no daily backups | Upgrade to Pro before paying users | Medium | Standard Postgres (`pg_dump`) |
| Commercial AI API (prod only) | Resume parse / evidence-locked tailor | Pay-per-token (low-cost small model) | Must have **no-training / zero-retention** terms for customer PII | Set hard monthly spend cap | Med (cap it!) | Abstracted behind `ai-gateway` |
| Paddle / Lemon Squeezy | Global payments & VAT/GST | No monthly fee | ~3–5% + fixed fee per sale | Only charges on revenue | Low | Abstracted behind `billing` |
| Sentry | Error monitoring | Free tier | Scrub PII before sending | Set event cap | Low | Swap DSN anytime |

## Hard checks before launch
- [ ] Switch customer PII inference off free consumer LLMs onto commercial zero-training API (with hard spend cap)
- [ ] Upgrade Supabase to Pro ($25/mo) once real users rely on it (eliminates 1-week pause + adds 7-day daily backups)
- [ ] Verify Remotive attribution link & `noindex` / no Google Jobs syndication compliance
- [ ] Confirm privacy policy, terms, and one-click account/resume deletion work end-to-end
