# Database Schema — `career-platform` (PostgreSQL / Supabase)

Lean normalized schema supporting the 7-day MVP + clean extension paths for v2 (learning paths, interview prep, direct employer postings).

## Core Tables

```sql
-- 1. User profiles (extends auth.users from Supabase Auth)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  target_role text,
  target_locations text[] default '{}',
  work_mode_pref text[] default '{}', -- remote | hybrid | onsite
  years_experience numeric(4,1),
  plan text not null default 'free',  -- free | sprint_7d | pro_monthly | pass_90d
  plan_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Jobs (aggregated from legal sources + cached user-pasted JDs)
create table jobs (
  id uuid primary key default gen_random_uuid(),
  source text not null,               -- usajobs | remotive | arbeitnow | user_paste | direct
  source_job_id text,                 -- external ID when from an API
  source_url text not null,           -- direct attribution/apply link
  source_attribution text,            -- e.g. "Via Remotive"
  allow_public_index boolean not null default false, -- enforce source ToS (e.g. no Google Jobs syndication)
  dedup_hash text not null unique,    -- sha256(normalized_company + normalized_title + normalized_location)
  company_name text not null,
  title text not null,
  location text,
  country_code text,                  -- US | GB | CA | AU | IN | GLOBAL
  work_mode text,                     -- remote | hybrid | onsite | unknown
  employment_type text,               -- full_time | part_time | contract | internship
  salary_min integer,
  salary_max integer,
  salary_currency text,
  description_text text not null,
  description_hash text not null,     -- for caching parsed JD requirements
  extracted_skills text[] default '{}',
  posted_at timestamptz,
  expires_at timestamptz,
  last_seen_at timestamptz not null default now(),
  is_active boolean not null default true,
  search_tsv tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(company_name, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(description_text, '')), 'C')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_jobs_search_tsv on jobs using gin (search_tsv);
create index idx_jobs_active_posted on jobs (is_active, posted_at desc);
create index idx_jobs_source on jobs (source, source_job_id);
create index idx_jobs_desc_hash on jobs (description_hash);

-- 3. Cached structured job-description extractions (saves 80%+ AI tokens)
create table job_jd_cache (
  description_hash text primary key,
  must_have_skills text[] default '{}',
  nice_to_have_skills text[] default '{}',
  seniority text,
  summary_json jsonb not null,
  model_used text not null,
  created_at timestamptz not null default now()
);

-- 4. Master resumes uploaded by users
create table resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Base Resume',
  original_filename text,
  storage_key text,                   -- Cloudflare R2 key (never public URL)
  raw_text text not null,
  structured_json jsonb not null,     -- editable canonical resume (facts have stable IDs)
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_resumes_user on resumes (user_id, created_at desc);

-- 5. Job-specific tailored resume versions (with evidence diff)
create table resume_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  base_resume_id uuid not null references resumes(id) on delete cascade,
  job_id uuid references jobs(id) on delete set null,
  label text not null,
  tailored_json jsonb not null,       -- rewritten sections linking source_fact_id
  diff_json jsonb not null,           -- before/after bullets + [ADD METRIC] markers
  pdf_storage_key text,
  created_at timestamptz not null default now()
);

create index idx_resume_versions_user on resume_versions (user_id, created_at desc);

-- 6. Explainable ATS & Match Analyses
create table ats_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade, -- nullable for anonymous lead-magnet check
  resume_id uuid references resumes(id) on delete set null,
  resume_version_id uuid references resume_versions(id) on delete set null,
  job_id uuid references jobs(id) on delete set null,
  jd_hash text not null,
  overall_score integer not null check (overall_score between 0 and 100),
  breakdown_json jsonb not null,      -- {skills, experience, keywords, formatting} + explanations
  missing_keywords text[] default '{}',
  suggestions_json jsonb not null,
  engine_version text not null,       -- e.g. 'det-v1' or 'det-v1+ai-v1'
  created_at timestamptz not null default now()
);

create index idx_ats_user on ats_analyses (user_id, created_at desc);

-- 7. Application Tracker
create table applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id uuid references jobs(id) on delete set null,
  resume_version_id uuid references resume_versions(id) on delete set null,
  company_name text not null,
  role_title text not null,
  job_url text,
  status text not null default 'saved', -- saved | applied | interview | offer | rejected | archived
  applied_at timestamptz,
  next_follow_up_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_applications_user_status on applications (user_id, status, updated_at desc);

-- 8. AI Usage, Token & Cost Ledger (enforces quotas + zero runaway spend)
create table ai_usage_logs (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  task_type text not null,            -- parse_resume | parse_jd | explain_ats | tailor_resume | interview_qa
  provider text not null,
  model text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  est_cost_usd numeric(10,6) not null default 0,
  cache_hit boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_ai_usage_user_month on ai_usage_logs (user_id, created_at desc);

-- 9. Payment / Entitlement Events (idempotent webhook log)
create table billing_events (
  id bigint generated always as identity primary key,
  provider text not null,             -- paddle | lemon_squeezy
  external_event_id text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  payload_json jsonb not null,
  processed_at timestamptz not null default now()
);
```

## Security & RLS Checklist (Before Production)
- Enable **Row Level Security (RLS)** on `profiles`, `resumes`, `resume_versions`, `ats_analyses`, `applications`, and `ai_usage_logs` (`auth.uid() = user_id`).
- Keep `jobs` public-readable only where `is_active = true` and `source <> 'user_paste'` (user-pasted jobs stay private to the user!).
- Never expose `billing_events` or raw `ai_usage_logs` to anonymous users.
- Provide a single **"Delete my account & all resumes"** endpoint that deletes R2 files first, then cascades `auth.users`.
