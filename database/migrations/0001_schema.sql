-- 0001_schema.sql
-- Consolidated production schema (PostgreSQL 14+, zero vendor lock-in).
-- Covers B2C, B2B multi-tenant orgs/RBAC, direct-apply jobs, async queue,
-- regional pricing/billing, skills taxonomy, scorecards, notifications, and audit logs.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Identity, Sessions & Verification
-- ---------------------------------------------------------------------------
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  email_verified_at timestamptz,
  display_name text,
  password_hash text,                       -- argon2id; nullable for OAuth-only users
  is_admin boolean not null default false,
  target_role text,
  target_locations text[] not null default '{}',
  work_mode_pref text[] not null default '{}',
  years_experience numeric(4,1),
  region_code text not null default 'US',   -- US | UK | EU | CA | AU | IN | ROW
  plan text not null default 'free',
  plan_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists oauth_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  provider text not null,                   -- google | github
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

create table if not exists email_verification_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists password_reset_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 2. B2B Multi-Tenant Companies & RBAC
-- ---------------------------------------------------------------------------
create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references users(id) on delete cascade,
  name text not null,
  slug text not null unique,
  website text,
  domain text,
  verification_status text not null default 'unverified', -- unverified | email_verified | domain_verified | suspended
  verification_token text,
  industry text,
  size_band text,
  location text,
  region_code text not null default 'US',
  description text,
  blind_screening_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_companies_owner on companies (owner_user_id);

create table if not exists company_members (
  company_id uuid not null references companies(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  role text not null default 'recruiter',   -- owner | recruiter | hiring_manager | viewer
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);

create table if not exists company_invites (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  email text not null,
  role text not null default 'recruiter',
  token_hash text not null unique,
  invited_by uuid references users(id) on delete set null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. Skills Taxonomy (Normalized Aliases)
-- ---------------------------------------------------------------------------
create table if not exists skill_aliases (
  canonical text not null,
  alias text not null primary key,
  category text not null default 'general'
);
create index if not exists idx_skill_aliases_canonical on skill_aliases (canonical);

-- ---------------------------------------------------------------------------
-- 4. Jobs (Direct Employer + Compliant Partner Feeds + Private Pastes)
-- ---------------------------------------------------------------------------
create table if not exists jobs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete set null,
  owner_user_id uuid references users(id) on delete cascade,
  slug text,
  source text not null,                     -- direct | usajobs | remotive | arbeitnow | user_paste
  source_job_id text,
  source_url text not null,
  source_attribution text,
  allow_public_index boolean not null default false,
  apply_mode text not null default 'external', -- direct | external
  status text not null default 'live',      -- draft | pending_review | live | paused | closed
  department text,
  dedup_hash text not null unique,
  company_name text not null,
  title text not null,
  location text,
  country_code text,
  work_mode text,                           -- remote | hybrid | onsite | unknown
  employment_type text,                     -- full_time | part_time | contract | internship
  salary_min integer,
  salary_max integer,
  salary_currency text,
  must_have_skills text[] not null default '{}',
  nice_to_have_skills text[] not null default '{}',
  extracted_skills text[] not null default '{}',
  description_text text not null,
  description_hash text not null,
  featured boolean not null default false,
  plan_tier text not null default 'free',   -- free | featured | urgent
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
create unique index if not exists idx_jobs_slug on jobs (slug) where slug is not null;
create index if not exists idx_jobs_search_tsv on jobs using gin (search_tsv);
create index if not exists idx_jobs_active_mode on jobs (apply_mode, is_active, posted_at desc);
create index if not exists idx_jobs_company on jobs (company_id) where company_id is not null;
create index if not exists idx_jobs_desc_hash on jobs (description_hash);

create table if not exists job_jd_cache (
  description_hash text primary key,
  must_have_skills text[] not null default '{}',
  nice_to_have_skills text[] not null default '{}',
  seniority text,
  summary_json jsonb not null,
  model_used text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 5. B2C Resumes, Analyses, Tailoring & Personal Application Tracker
-- ---------------------------------------------------------------------------
create table if not exists resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  label text not null default 'Base Resume',
  original_filename text,
  storage_backend text not null default 'local',
  storage_key text,
  sha256_hash text,
  raw_text text not null,
  structured_json jsonb not null,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_resumes_user on resumes (user_id, created_at desc);

create table if not exists resume_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  base_resume_id uuid not null references resumes(id) on delete cascade,
  job_id uuid references jobs(id) on delete set null,
  label text not null,
  tailored_json jsonb not null,
  diff_json jsonb not null,
  pdf_storage_key text,
  docx_storage_key text,
  created_at timestamptz not null default now()
);
create index if not exists idx_resume_versions_user on resume_versions (user_id, created_at desc);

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

create table if not exists applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  job_id uuid references jobs(id) on delete set null,
  resume_version_id uuid references resume_versions(id) on delete set null,
  company_name text not null,
  role_title text not null,
  job_url text,
  status text not null default 'saved',     -- saved | applied | screening | interview | offer | rejected | archived
  applied_at timestamptz,
  next_follow_up_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_applications_user_status on applications (user_id, status, updated_at desc);

-- ---------------------------------------------------------------------------
-- 6. B2B Bulk Shortlisting, Direct Applicants & Scorecards
-- ---------------------------------------------------------------------------
create table if not exists shortlist_batches (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references users(id) on delete set null,
  company_id uuid references companies(id) on delete cascade,
  job_id uuid references jobs(id) on delete set null,
  role_title text not null,
  job_description text not null,
  must_have_skills text[] not null default '{}',
  blind_screening boolean not null default false,
  status text not null default 'queued',    -- queued | processing | completed | failed
  total_files integer not null default 0,
  processed_files integer not null default 0,
  failed_files integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_batches_company on shortlist_batches (company_id, created_at desc);

create table if not exists job_applicants (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete cascade,
  job_id uuid references jobs(id) on delete cascade,
  batch_id uuid references shortlist_batches(id) on delete cascade,
  candidate_user_id uuid references users(id) on delete set null,
  full_name text not null,
  email text,
  phone text,
  resume_filename text,
  resume_storage_key text,
  resume_sha256 text,
  resume_raw_text text not null,
  cover_note text,
  match_score integer not null check (match_score between 0 and 100),
  verdict text not null default 'review',   -- strong_shortlist | review | hold
  breakdown_json jsonb not null default '{}'::jsonb,
  matched_skills text[] not null default '{}',
  missing_must_haves text[] not null default '{}',
  missing_skills text[] not null default '{}',
  evidence_snippets text[] not null default '{}',
  stage text not null default 'new',        -- new | shortlisted | screening | interview | offer | rejected
  hr_notes text,
  source text not null default 'direct_apply', -- direct_apply | hr_bulk_upload
  consent_at timestamptz,
  retention_delete_after timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_applicants_job_score on job_applicants (job_id, match_score desc);
create index if not exists idx_applicants_batch_score on job_applicants (batch_id, match_score desc);
create index if not exists idx_applicants_company_stage on job_applicants (company_id, stage, created_at desc);

create table if not exists applicant_scorecards (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references job_applicants(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  reviewer_user_id uuid not null references users(id) on delete cascade,
  overall_rating integer not null check (overall_rating between 1 and 5),
  decision text not null default 'neutral', -- strong_yes | yes | neutral | no | strong_no
  notes text,
  created_at timestamptz not null default now(),
  unique (applicant_id, reviewer_user_id)
);

create table if not exists applicant_stage_history (
  id bigint generated always as identity primary key,
  applicant_id uuid not null references job_applicants(id) on delete cascade,
  changed_by uuid references users(id) on delete set null,
  from_stage text,
  to_stage text not null,
  reason text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 7. PostgreSQL Background Job Queue (FOR UPDATE SKIP LOCKED)
-- ---------------------------------------------------------------------------
create table if not exists background_jobs (
  id bigint generated always as identity primary key,
  kind text not null,                       -- parse_score_cv | sync_feed | send_email | retention_cleanup
  payload_json jsonb not null,
  status text not null default 'queued',    -- queued | running | completed | failed
  attempts integer not null default 0,
  max_attempts integer not null default 3,
  run_at timestamptz not null default now(),
  locked_by text,
  locked_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_bg_jobs_claim on background_jobs (status, run_at) where status = 'queued';

-- ---------------------------------------------------------------------------
-- 8. Region-Wise Pricing, Billing, Credits & Usage Metering
-- ---------------------------------------------------------------------------
create table if not exists pricing_regions (
  region_code text primary key,             -- US | UK | EU | CA | AU | IN | ROW
  label text not null,
  currency text not null,                   -- USD | GBP | EUR | CAD | AUD | INR
  symbol text not null,
  -- B2C prices in minor units (cents/pence/paise)
  b2c_sprint_7d integer not null,
  b2c_pro_monthly integer not null,
  b2c_pass_90d integer not null,
  b2c_teardown integer not null,
  -- B2B prices in minor units
  b2b_direct_job_post integer not null,
  b2b_featured_boost integer not null,
  b2b_hr_growth_monthly integer not null,
  b2b_agency_scale_monthly integer not null
);

create table if not exists subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  company_id uuid references companies(id) on delete cascade,
  provider text not null,                   -- paddle | lemon_squeezy | razorpay
  external_subscription_id text unique,
  plan_code text not null,
  region_code text not null references pricing_regions(region_code),
  currency text not null,
  status text not null default 'active',    -- active | past_due | cancelled | expired
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((user_id is not null) <> (company_id is not null))
);

create table if not exists job_post_credits (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  credits_remaining integer not null default 0,
  source_event_id text,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists usage_counters (
  id bigint generated always as identity primary key,
  subject_type text not null,               -- user | company
  subject_id uuid not null,
  metric text not null,                     -- ats_checks | cv_screens | llm_tokens
  period_ym text not null,                  -- e.g. 2026-12
  count integer not null default 0,
  unique (subject_type, subject_id, metric, period_ym)
);

create table if not exists billing_events (
  id bigint generated always as identity primary key,
  provider text not null,
  external_event_id text not null unique,
  user_id uuid references users(id) on delete set null,
  company_id uuid references companies(id) on delete set null,
  event_type text not null,
  payload_json jsonb not null,
  processed_at timestamptz not null default now()
);

create table if not exists ai_usage_logs (
  id bigint generated always as identity primary key,
  user_id uuid references users(id) on delete set null,
  company_id uuid references companies(id) on delete set null,
  task_type text not null,
  provider text not null,
  model text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  est_cost_usd numeric(10,6) not null default 0,
  cache_hit boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 9. Notifications, Moderation & Immutable Audit Log
-- ---------------------------------------------------------------------------
create table if not exists notification_preferences (
  user_id uuid primary key references users(id) on delete cascade,
  job_alerts_enabled boolean not null default true,
  application_updates boolean not null default true,
  hr_digest_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists job_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  keywords text not null,
  work_mode text,
  country_code text,
  frequency text not null default 'weekly', -- daily | weekly
  last_sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists abuse_reports (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references jobs(id) on delete set null,
  reporter_user_id uuid references users(id) on delete set null,
  reason text not null,
  details text,
  status text not null default 'open',      -- open | reviewed | actioned | dismissed
  created_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id bigint generated always as identity primary key,
  company_id uuid references companies(id) on delete set null,
  actor_user_id uuid references users(id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_company on audit_logs (company_id, created_at desc);
