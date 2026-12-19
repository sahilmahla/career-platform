# Roadmap — `career-platform` (Working Name)

## Phase 0 — Alignment & Brand-Safe Setup (Current)
- [x] Research competitors, legal job APIs, SEO/AdSense rules, and cloud pricing
- [x] Write brutally honest analysis (`docs/BUSINESS-ANALYSIS.md`)
- [x] Design modular monolith architecture & PostgreSQL schema
- [ ] **GATE: Founder approves MVP scope, stack, and initial audience**

## Milestone 1 — 7-Day Sellable MVP (`v0.1.0`)
**Goal:** One complete, trustworthy loop a real job seeker can use and pay for:
`Upload Resume -> Pick/Paste Job -> Explainable ATS Score -> Evidence-Locked Tailored PDF -> Track Application`.

- **Day 1 — Foundation & Auth:** Next.js + TypeScript + Tailwind + `src/config/brand.ts`, Supabase schema/RLS migrations, Auth (Google + email), health check `/api/health`, CI pipeline.
- **Day 2 — Resume Ingestion & Profile Editor:** PDF/DOCX upload validation, R2 storage (or DB text fallback in dev), text extraction, editable structured JSON resume with stable fact IDs.
- **Day 3 — Legal Job Aggregation + Paste Fallback:** `JobSource` adapter + USAJOBS / Remotive (attribution & no-Google-Jobs rule) / Arbeitnow + dedup + expiry + Postgres FTS + **Paste-any-JD** flow.
- **Day 4 — Deterministic ATS Analyzer (Public Lead Magnet):** Zero-cost keyword, section, formatting, and readability scorer with transparent bucket breakdown (works without login for top-level preview!).
- **Day 5 — Evidence-Locked AI Tailorer + Diff View:** PII redaction, cached JD extraction, structured rewrite prompt enforcing `source_fact_id` + `[ADD METRIC]`, side-by-side diff UI, `ai_usage_logs` quotas.
- **Day 6 — ATS-Safe PDF Export + Application Tracker:** Clean single-column PDF export (2 templates), Saved → Applied → Interview → Offer/Rejected tracker linked to resume versions.
- **Day 7 — Launch Readiness:** Privacy policy & terms (especially resume/AI data handling), account deletion flow, Sentry, smoke tests, staging deploy, **manual approval** for production launch.

## Milestone 2 — Revenue & Growth (`v0.2.0`, Weeks 2–4)
- [ ] Merchant of Record checkout (Paddle / Lemon Squeezy): `$9` 7-day sprint, `$19/mo`, `$39` 90-day pass, India PPP
- [ ] Shareable free ATS checker landing pages (high-intent SEO)
- [ ] Optional `$49–$79` Done-for-You teardown intake (fastest early revenue)
- [ ] Onboarding analytics & conversion funnel tracking (privacy-friendly)

## Milestone 3 — Retention & Expansion (`v0.3.0+`, Only After Paying Users)
- [ ] DOCX export (if requested)
- [ ] Job-specific interview Q&A generator (text first)
- [ ] Personalized skill-gap & learning roadmaps
- [ ] Commercial licensed job feeds (once revenue pays for licensing)
- [ ] Direct employer featured job postings (higher-margin B2B revenue)
- [ ] Optional: move heavy parsing/ingestion to a dedicated Go or Python service if measurable limits are hit
