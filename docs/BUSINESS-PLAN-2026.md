# Business Plan & Competitive Strategy (2026)

> **Core constraint:** Zero wasted spend. Free-tier infrastructure first; never pay for ads, servers, or paid APIs until real buyer demand pays for them.  
> **Related:** [TASKS.md](../TASKS.md) · [docs/PRICING-BENCHMARK.md](PRICING-BENCHMARK.md) · [docs/DEPLOY-V01.md](DEPLOY-V01.md)

---

## 1. Honest Verdict: Will 100,000 Aggregated Jobs + AdSense Work in 6 Months?

### The short answer: **Do NOT bet your business on aggregated job pages + AdSense alone.**

Here is the real math and Google policy reality:

### A. Google Search & Duplicate Job Policy
- **Google for Jobs (`JobPosting` schema)** prohibits slapping structured data on multi-job list pages and penalizes **thin / duplicate aggregated listings** copied from third-party feeds with no unique value.
- **Canonical dominance:** When the same job appears on Greenhouse/Lever, LinkedIn, Indeed, Naukri, and a new domain, Google clusters duplicates and ranks the **high-authority domain first**. A brand-new domain rarely wins competitive job keywords inside 6 months purely from syndicated listings.
- **Expired-job risk:** High volumes of stale/closed external jobs trigger domain-wide suppression in Search Console. That is why we currently emit `JobPosting` JSON-LD **strictly on verified direct-employer roles**.

### B. Realistic AdSense RPM Math (Job / Career Niche)

| Audience | Typical Job-Board RPM (per 1,000 pageviews) | Pageviews needed for **$1,000/mo** | Pageviews needed for **$5,000/mo** |
|---|---:|---:|---:|
| **India** | **~$0.50 – $2.00** (₹40 – ₹170) | **500k – 2.0M / mo** | **2.5M – 10.0M / mo** |
| **US / UK / CA / AU** | **~$5 – $12** | **85k – 200k / mo** | **420k – 1.0M / mo** |
| **Blended (60% IN / 40% US+UK)** | **~$2.50 – $5.00** | **200k – 400k / mo** | **1.0M – 2.0M / mo** |

### C. Why Subscriptions & One-Time Passes Crush AdSense Early
To make **$5,000/mo**:
- **AdSense (India-heavy):** **2.5M – 10M pageviews / month**
- **Consumer one-time passes (`$69` 90-day / `₹1,799`):** **~73 US/UK sales/mo** (or ~230 India sales/mo)
- **Recruiting agencies (`$295/mo` or `₹7,999/mo`):** **17 US/UK agencies** (or ~53 India agencies)

**Verdict on AdSense:** Keep it strictly as a **Phase-2 bonus layer** (free tier only, on **original tool/guide pages** like `/ats-checker/[role]` and `/resume-screening/[role]`, never spammy duplicated job pages) once organic traffic passes **~50k+ monthly visits**. It is **not** a viable primary revenue engine in months 1–6.

---

## 2. Full Competitor Analysis

### A. Hiring Teams & Recruiting Agencies (B2B)

| Competitor | Core Offer | Verified Market Price | Weaknesses / Gaps We Exploit |
|---|---|---|---|
| **Manatal** | Agency ATS + CRM + client guest portals + basic AI matching | **$15–$55 / user / mo** annual ($19–$59 monthly) | Per-seat pricing; generic match score without verbatim resume quote proof; no anti-AI-spam audit. |
| **Zoho Recruit** | Corporate HR or Staffing Agency ATS/CRM + Zia AI matching | **$25–$75 / user / mo** annual ($30–$90 monthly) + GST | Clunky UI; Zia AI locked behind **$50+/user/mo** tier; per-seat tax grows fast for agencies. |
| **Recruiterflow** | Agency ATS + CRM + multichannel outreach sequences | **$119 / user / mo** annual ($149 monthly) | Expensive per seat; full AI agents (**AIRA**) gated behind custom enterprise quotes. |
| **Breezy HR** | Flat-rate SMB ATS, scorecards, e-sign, job distribution | **$157–$439 / mo** annual ($189–$529 monthly) | AI Insights & spam filtering consume **extra paid credits** (~$30/100k credits). |
| **Workable** | All-in-one SMB ATS + HR suite add-ons | **$299–$719 / mo** annual ($360+ monthly, scales by **total headcount**) | Punishes growing companies; video/text/tests cost **$59–$109/mo extra each**; AI credits capped. |
| **Ashby** | Startup ATS + scheduling + deep hiring analytics | **~$300–$400+ / mo** (scales by headcount) | Overkill & pricey for small agencies; internal AI review credits. |
| **TestGorilla** | 350+ pre-employment tests + AI interviews | **$215–$520 / mo** (**annual lock-in: $2,580–$6,240/yr**) | Hard annual contracts; ATS sync only at **$520/mo** tier. |
| **hireEZ** | Open-web AI sourcing + `ResumeSense` fraud checks + outreach | **$494 / mo** solo; teams **$6.6k–$25k+/yr** | Way out of reach for small Indian/global agencies & startups. |

**Our Clear B2B Edge (Why agencies pay us *alongside* Zoho/Manatal/spreadsheets):**
1. **No migration required:** Acts as the **Screening + Client Delivery Layer** on top of any existing inbox/ATS.
2. **Flat pricing, zero seat tax, zero AI credit anxiety, zero annual lock-in.**
3. **Verifiable evidence, not black-box scores:** Every rank links to **exact verbatim resume quotes** + deterministic **must-have pass/fail gates**.
4. **Built-in anti-AI-spam & keyword-stuffing checks** (huge 2026 hiring pain).
5. **Shareable Client Shortlist Pack** *(to build — `CA-1`)*: Agencies send clients **one clean link** with top 5 ranked profiles, Blind Mode toggle, tailored verification questions, and `Approve / Reject` buttons — creating a **built-in viral loop** where every client sees our brand!

---

### B. Job Seekers & Career Tools (B2C)

| Competitor | Core Offer | Verified Market Price | Weaknesses / Gaps We Exploit |
|---|---|---|---|
| **Teal** | Job tracker + AI resume builder + keyword matching | **$13/wk · $29/mo · $79/qtr** (auto-renew) | Weekly/quarterly renewal traps; US-centric pricing (expensive in India); no direct bulk ATS job index. |
| **Rezi** | ATS-safe resume builder + AI writer | **$29/mo · $149 lifetime** | Weak interview prep, no career coach board, no integrated live job board. |
| **Jobscan** | Deep ATS keyword scanner & match rate | **$49.95/mo · $89.95/qtr** (7-day trial auto-renews) | Very expensive monthly; thin builder compared to Studio; notorious auto-renewal complaints. |
| **Resume Worded** | Line-by-line resume & LinkedIn grader | **$49/mo · $99/qtr · $229/yr** | No job board, no Kanban CRM, no native DOCX studio. |
| **Kickresume** | Visual design templates + AI writer | **~$24/mo · ~$54/qtr · ~$8–9/mo annual** | Visual multi-column templates can trip legacy ATS parsers; weak targeting/honesty guardrails. |
| **Raw Claude / ChatGPT** | General-purpose chat, rewriting, Q&A | **$0 – $20/mo** | **Cannot** output print-perfect PDF/DOCX across 56 layouts, maintain a live 32k direct-ATS job board, track applications/offers, or prevent hallucinated metrics without prompting discipline. |

**Our Clear B2C Edge:**
1. **Honest, no-auto-renewal passes:** One-time **7-Day Sprint (`$11` / `₹299`)** and **90-Day Pass (`$69` / `₹1,799`)** — **10%+ below competitors** with **true India PPP pricing**.
2. **Evidence-locked tailoring:** Inserts `[ADD METRIC]` instead of fabricating fake revenue numbers.
3. **One connected workspace (beats 6 tabs + raw chat):** `32k+ direct-employer jobs` → `Resume match %` → `Tailor` → `56 PDF/DOCX templates` → `Interview Prep` → `Tracker & Offer Compare`.
4. **Zero-signup free tools for SEO acquisition:** Free PDF/DOCX ATS checker, free role checklists, free starter template, free salary/offer calculator.

---

## 3. Dual-Track Business Plan (Primary + Built-In Fallback)

We do **not** put all eggs in one fragile basket — and we do **not** spend money on speculative infra before demand.

### Track A (Primary, Months 1–3): **Hiring Teams & Recruiting Agencies**
- **Target buyer:** 5–25 person recruiting agencies, staffing shops, and 20–150 person startups (India + US/UK/EU).
- **Wedge offer (Zero tech wait):** *"Send 1 JD + 30–100 CVs; get a ranked, evidence-quoted, blind-ready client shortlist link in 15 minutes — free pilot."*
- **Pricing:** Free 1-batch pilot → **HR Growth (`$169/mo` | `₹4,499/mo`)** or **Agency (`$295/mo` | `₹7,999/mo`)**.
- **Acquisition ($0 spend):**
  - 50 targeted LinkedIn/email DMs per week to active agency founders & hiring managers posting roles with "urgent / high volume".
  - Viral footer on every **Shareable Client Shortlist Link** (`Shortlisted with ProofFit — run your own batch free`).
  - 14 existing `/resume-screening/[role]` SEO pages expanded with **original rubric templates & sample blind scorecards**.
- **90-Day Gate (Kill/Pivot Metric):**
  - Run **150+ outbound touches** and **15+ free pilots**.
  - **Green light (double down):** `>= 3` paying monthly customers (`~$500–$900 MRR` or `₹15k–₹25k/mo`).
  - **Yellow light (re-position):** Pilots like it but won't pay monthly → switch to **pay-per-shortlist packs** (`$49/role` or `₹999/role`).
  - **Red light (pivot to Track B):** `<10%` pilot reply rate after 150+ tailored messages → freeze new B2B feature work and shift focus to Track B.

### Track B (Fallback & Free Traffic Engine): **Consumer Career Suite + High-Intent SEO**
- **Why this works even if B2B stalls:** Every tool is **already built and runs almost entirely client-side / free-tier**. Cost to keep running on Vercel free tier: **$0/mo**.
- **Growth engine ($0 spend — NOT duplicate job scrapes!):**
  - Build **original, genuinely useful programmatic SEO pages** that Google *does* rank:
    - `/ats-checker/[role]` (expand 14 → 50+ high-volume roles: QA, DevOps, MBA, Nurse, Accountant, CA, Sales, HR, fresher)
    - `/resume-examples/[role]` (real downloadable templates rendered from our 56-template engine!)
    - `/interview-questions/[role]` (interactive STAR scorer embed!)
    - `/salary-offer-calculator/[country]` (India CTC-to-in-hand + US/UK take-home comparison — huge viral shares!)
    - `/companies/[company]` (original hiring-bar & interview-prep page built around our verified direct-ATS boards — Stripe, Paytm, CRED, Meesho, Bosch, Datadog, OpenAI!)
  - Distribute short demos on **LinkedIn, Reddit (`r/resumes`, `r/developersIndia`, `r/jobs`), YouTube Shorts / X** showing **"Why ChatGPT got your resume flagged"** + free PDF/DOCX checker.
- **Monetization stack (in priority order):**
  1. **One-time 7-Day Sprint (`$11` / `₹299`) & 90-Day Pass (`$69` / `₹1,799`)** — instant cash, zero churn guilt.
  2. **Lifetime Resume Studio (`$99` / `₹2,999`)** — undercuts Rezi (`$149`) cleanly.
  3. **High-margin affiliate partnerships** (only genuine career tools/courses/interview prep platforms — pays `$20–$80/conversion`, 10× higher than AdSense!).
  4. **Ethical Display Ads / AdSense (ONLY after 50k+ monthly pageviews):** strictly on free-tier users viewing original editorial/tool pages — **never** on paid users, **never** on `/employer/*`, **never** on thin duplicate job pages.

---

## 4. Realistic Financial Projection (Zero-Waste Bootstrapped)

| Milestone | Track A (B2B) | Track B (B2C Passes + Affiliates) | Infra Cost | Realistic Monthly Profit |
|---|---|---|---|---|
| **Month 1 (Validation)** | 0–2 pilots → 1 paid ($169 or ₹4.5k) | 5–15 one-time passes | **$0** (Vercel free) | **$50 – $300** |
| **Month 3 (Traction)** | 3–6 agencies/HR ($500–$1.5k) | 30–60 passes + affiliates ($500–$1.5k) | **$0 – $20** (domain + cheap DB/VPS) | **$1,000 – $3,000** |
| **Month 6 (Scale)** | 10–15 agencies ($2.5k–$4.5k) | 80–150 passes + SEO growth ($1.5k–$3.5k) | **$20 – $60** (VPS + R2 + email) | **$3,900 – $7,900** |
| **Month 12 (Both working)** | 20–35 agencies ($5k–$9k) | 150–300 passes + ads on 100k+ PVs ($3k–$7k) | **$60 – $150** | **$8,000 – $15,000+** |

> **Golden Rule:** Never upgrade hosting or buy paid APIs ahead of revenue. Upgrade **only** when paying users force the bottleneck.

---

## 5. Exact Immediate Priority Order (No Random Features!)

1. **Wire real checkout + PostgreSQL** *only as needed for first paying customer* (`Paddle` for global / `Razorpay` for India UPI + GST).
2. **Build `CA-1` Shareable Client Shortlist Pack** (highest ROI B2B differentiator + viral loop!).
3. **Build `CA-2` Anti-AI-Spam & Keyword-Stuffing Flag** inside Shortlister (beats Breezy paid credits & hireEZ `$494/mo`!).
4. **Build `CA-6` Original High-Intent SEO Assets** (India CTC/offer calculator + downloadable Resume Examples gallery + 40+ role ATS/interview pages + company hiring hubs) — zero duplicate-content risk, works even if B2B takes longer!
5. **Do 50 real outreach pilots before adding more infrastructure.**
