-- 0001_init.sql
-- 100% standard, vendor-portable PostgreSQL schema (PostgreSQL 14+).
-- Zero dependency on Supabase auth.users, Edge Functions, or proprietary extensions.
-- Safe to run on: local Postgres, Docker Postgres, Neon, Supabase, RDS, or Oracle VM.

create extension if not exists pgcrypto;

-- 1. Self-owned users & auth tables (portable across Better Auth / Auth.js / custom OAuth)
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  email_verified_at timestamptz,
  display_name text,
  password_hash text,                 -- nullable for OAuth-only accounts
  target_role text,
  target_locations text[] not null default '{}',
  work_mode_pref text[] not null default '{}', -- remote | hybrid | onsite
  years_experience numeric(4,1),
  plan text not null default 'free',  -- free | sprint_7d | pro_monthly | pass_90d
  plan_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists oauth_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  provider text not null,             -- google | github
  provider_account_id text not null,
  created_at timestamptz not null default now(),
  unique (provider, provider_account_id)
);

create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_sessions_user on sessions (user_id);
create index if not exists idx_sessions_expires on sessions (expires_at);

-- 2. Jobs (legal sources + private user-pasted JDs)
create table if not exists jobs (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references users(id) on delete cascade, -- non-null only for private user_paste
  source text not null,               -- usajobs | remotive | arbeitnow | user_paste | direct
  source_job_id text,
  source_url text not null,
  source_attribution text,
  allow_public_index boolean not null default false,
  dedup_hash text not null unique,
  company_name text not null,
  title text not null,
  location text,
  country_code text,
  work_mode text,                     -- remote | hybrid | onsite | unknown
  employment_type text,
  salary_min integer,
  salary_max integer,
  salary_currency text,
  description_text text not null,
  description_hash text not null,
  extracted_skills text[] not null default '{}',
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

create index if not exists idx_jobs_search_tsv on jobs using gin (search_tsv);
create index if not exists idx_jobs_active_posted on jobs (is_active, posted_at desc);
create index if not exists idx_jobs_source on jobs (source, source_job_id);
create index if not exists idx_jobs_desc_hash on jobs (description_hash);
create index if not exists idx_jobs_owner on jobs (owner_user_id) where owner_user_id is not null;

-- 3. Cached structured job-description extractions (cuts AI token cost)
create table if not exists job_jd_cache (
  description_hash text primary key,
  must_have_skills text[] not null default '{}',
  nice_to_have_skills text[] not null default '{}',
  seniority text,
  summary_json jsonb not null,
  model_used text not null,
  created_at timestamptz not null default now()
);

-- 4. Master resumes uploaded by users
create table if not exists resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  label text not null default 'Base Resume',
  original_filename text,
  storage_backend text not null default 'local', -- local | s3
  storage_key text,
  raw_text text not null,
  structured_json jsonb not null,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_resumes_user on resumes (user_id, created_at desc);

-- 5. Job-specific tailored resume versions (evidence-locked diff)
create table if not exists resume_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  base_resume_id uuid not null references resumes(id) on delete cascade,
  job_id uuid references jobs(id) on delete set null,
  label text not null,
  tailored_json jsonb not null,
  diff_json jsonb not null,
  pdf_storage_key text,
  created_at timestamptz not null default now()
);

create index if not exists idx_resume_versions_user on resume_versions (user_id, created_at desc);

-- 6. Explainable ATS & Match Analyses
create table if not exists ats_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  resume_id uuid references resumes(id) on delete set null,
  resume_version_id uuid references resume_versions(id) on delete set null,
  job_id uuid references jobs(id) on delete set null,
  jd_hash text not null,
  overall_score integer not null check (overall_score between 0 and 100),
  breakdown_json jsonb not null,
  missing_keywords text[] not null default '{}',
  suggestions_json jsonb not null,
  engine_version text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_ats_user on ats_analyses (user_id, created_at desc);

-- 7. Application Tracker
create table if not exists applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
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

create index if not exists idx_applications_user_status on applications (user_id, status, updated_at desc);

-- 8. AI Usage, Token & Cost Ledger
create table if not exists ai_usage_logs (
  id bigint generated always as identity primary key,
  user_id uuid references users(id) on delete set null,
  task_type text not null,
  provider text not null,
  model text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  est_cost_usd numeric(10,6) not null default 0,
  cache_hit boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_usage_user_month on ai_usage_logs (user_id, created_at desc);

-- 9. Payment / Entitlement Events (idempotent webhook log)
create table if not exists billing_events (
  id bigint generated always as identity primary key,
  provider text not null,             -- paddle | lemon_squeezy | stripe
  external_event_id text not null unique,
  user_id uuid references users(id) on delete set null,
  event_type text not null,
  payload_json jsonb not null,
  processed_at timestamptz not null default now()
);
