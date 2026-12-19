# B2B & Two-Sided Commercial Strategy

## Why the Pivot to Two-Sided (Candidate + Employer HR)

Relying on job-seeker subscriptions alone hits high churn (users cancel the week they get hired), and raw job-aggregator feeds redirect users off-site to competing job boards.

Adding **Employer / HR Direct Posting + Automated Resume Shortlisting** fixes both problems at once:

1. **Solves the off-site redirect problem:** Direct employer listings live natively at `/jobs/[slug]` with **on-platform Direct Apply** (PDF/DOCX upload straight into the company's ranked HR inbox — zero bounce to rival boards).
2. **Real revenue density:**
   - Job seekers: Free tools + optional `$9` 7-day / `$39` 90-day passes (India PPP: ₹199 / ₹999).
   - **Employers / HR teams (primary revenue engine):**
     - **Free Pilot:** 1 bulk shortlist batch (up to 10 resumes) so HR sees real value before paying.
     - **Direct Job Post:** `$99` per 30-day direct listing (auto-ranked applicant inbox included; India PPP: ₹2,999).
     - **HR Shortlist Growth:** `$249/mo` (unlimited bulk PDF/DOCX batches, 5 active direct jobs, CSV exports, team notes; India PPP: ₹7,999/mo).
     - **Featured / Urgent Boost:** `+$49` pinned placement & highlight badge.

## Unit Economics Comparison

| Revenue path | Customers needed for $5,000/mo | Churn profile |
|---|---|---|
| $19/mo job-seeker subs | ~265 paying users (~10k+ signups) | Very high (1–3 mo) |
| **$249/mo HR Growth plans** | **20 SMB companies / recruiters** | Low–medium (ongoing hiring) |
| **$99 direct job posts** | **50 postings/mo** (or 15 Growth + 13 posts) | Repeat per role opened |

## Distribution to First 10 Paying HR Customers

1. Offer small startups, agencies, and campus/tech recruiters a **free 30-resume shortlist** for one live open role — send back the ranked evidence CSV in 10 minutes.
2. Convert satisfied recruiters to a **$99 direct job post** (keeping candidates on-platform instead of redirecting away).
3. Clearly separate **Direct Apply Jobs** (native, zero redirect) from **External Partner Feeds** (Remotive / Arbeitnow / USAJOBS, always labeled honestly and opening `/jobs/[id]` full details first).

## Compliance Notes

- External job feed listings **must** keep attribution and direct source links, and must not pretend to be native direct postings.
- Bulk-uploaded candidate resumes contain PII: require employer attestation of hiring purpose, support deletion, and redact PII before any external model API call.
