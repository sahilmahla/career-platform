-- 0002_employer_b2b.sql
-- Two-sided Employer / HR platform tables (100% standard PostgreSQL, zero vendor lock-in).

create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references users(id) on delete cascade,
  name text not null,
  slug text not null unique,
  website text,
  industry text,
  size_band text,                     -- 1-10 | 11-50 | 51-200 | 201-1000 | 1000+
  location text,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_companies_owner on companies (owner_user_id);

create table if not exists company_members (
  company_id uuid not null references companies(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  role text not null default 'recruiter', -- owner | recruiter | hiring_manager
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);

-- Extend jobs to support native direct-employer postings & on-platform applications
alter table jobs
  add column if not exists company_id uuid references companies(id) on delete set null,
  add column if not exists slug text,
  add column if not exists apply_mode text not null default 'external', -- direct | external
  add column if not exists department text,
  add column if not exists must_have_skills text[] not null default '{}',
  add column if not exists nice_to_have_skills text[] not null default '{}',
  add column if not exists featured boolean not null default false,
  add column if not exists plan_tier text not null default 'free'; -- free | featured | urgent

create unique index if not exists idx_jobs_slug on jobs (slug) where slug is not null;
create index if not exists idx_jobs_apply_mode on jobs (apply_mode, is_active, posted_at desc);

-- Direct candidate applications & HR bulk-uploaded resumes live in one unified pipeline
create table if not exists shortlist_batches (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references users(id) on delete set null,
  company_id uuid references companies(id) on delete set null,
  role_title text not null,
  job_description text not null,
  must_have_skills text[] not null default '{}',
  candidate_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists job_applicants (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references jobs(id) on delete cascade,
  batch_id uuid references shortlist_batches(id) on delete cascade,
  candidate_user_id uuid references users(id) on delete set null,
  full_name text not null,
  email text,
  phone text,
  resume_filename text,
  resume_storage_key text,
  resume_raw_text text not null,
  cover_note text,
  match_score integer not null check (match_score between 0 and 100),
  verdict text not null default 'review', -- strong_shortlist | review | hold
  breakdown_json jsonb not null default '{}'::jsonb,
  matched_skills text[] not null default '{}',
  missing_must_haves text[] not null default '{}',
  missing_skills text[] not null default '{}',
  evidence_snippets text[] not null default '{}',
  stage text not null default 'new',      -- new | shortlisted | interview | offer | rejected
  hr_notes text,
  source text not null default 'direct_apply', -- direct_apply | hr_bulk_upload
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_applicants_job_score on job_applicants (job_id, match_score desc);
create index if not exists idx_applicants_batch_score on job_applicants (batch_id, match_score desc);
create index if not exists idx_applicants_stage on job_applicants (stage, created_at desc);
