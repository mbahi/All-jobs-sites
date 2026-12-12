-- Run this once in your Supabase project's SQL Editor.
-- auth.users is managed by Supabase Auth already.

-- Scraped job listings — not owned by any one user, so no user_id and
-- no per-row RLS beyond "anyone signed in can read, only the service
-- role (the scraper) can write."
create table if not exists public.job_listings (
  id uuid primary key default gen_random_uuid(),
  source text not null,              -- 'jobberman' | 'myjobmag' | ...
  external_id text not null,         -- the source site's own listing id/slug
  title text not null,
  company text,
  location text,
  description text not null,
  url text not null,
  posted_at timestamptz,
  scraped_at timestamptz not null default now(),
  unique (source, external_id)
);

create index if not exists job_listings_scraped_at_idx on public.job_listings(scraped_at desc);

alter table public.job_listings enable row level security;

create policy "Anyone signed in can read job listings"
  on public.job_listings for select
  using (auth.role() = 'authenticated');

-- A user's uploaded CV — the extracted text is what matching runs
-- against; the raw file itself isn't stored here (see SETUP.md for the
-- storage-bucket note).
create table if not exists public.cv_uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  file_name text not null,
  raw_text text not null,
  skills jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists cv_uploads_user_id_idx on public.cv_uploads(user_id);

alter table public.cv_uploads enable row level security;

create policy "Users can view their own CV uploads"
  on public.cv_uploads for select
  using (auth.uid() = user_id);

create policy "Users can insert their own CV uploads"
  on public.cv_uploads for insert
  with check (auth.uid() = user_id);

create policy "Users can delete their own CV uploads"
  on public.cv_uploads for delete
  using (auth.uid() = user_id);

-- A scored match between one CV upload and one job listing. Recomputed
-- (upserted) whenever a CV is matched against the current listing set.
create table if not exists public.cv_matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cv_upload_id uuid not null references public.cv_uploads(id) on delete cascade,
  job_listing_id uuid not null references public.job_listings(id) on delete cascade,
  score numeric not null,
  matched_terms jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (cv_upload_id, job_listing_id)
);

create index if not exists cv_matches_user_id_idx on public.cv_matches(user_id);
create index if not exists cv_matches_cv_upload_id_idx on public.cv_matches(cv_upload_id);

alter table public.cv_matches enable row level security;

create policy "Users can view their own matches"
  on public.cv_matches for select
  using (auth.uid() = user_id);

create policy "Users can insert their own matches"
  on public.cv_matches for insert
  with check (auth.uid() = user_id);

-- A paid CV-revamp request — goes through Paystack payment, then an
-- admin reviews/edits the AI-drafted revamp before it's released to the
-- user. Never auto-delivered without the admin_review step.
create table if not exists public.revamp_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cv_upload_id uuid not null references public.cv_uploads(id) on delete cascade,
  target_role text not null,
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'queued', 'admin_review', 'approved', 'delivered', 'rejected')),
  payment_reference text,
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed')),
  draft_text text,
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists revamp_requests_user_id_idx on public.revamp_requests(user_id);
create index if not exists revamp_requests_status_idx on public.revamp_requests(status);

alter table public.revamp_requests enable row level security;

create policy "Users can view their own revamp requests"
  on public.revamp_requests for select
  using (auth.uid() = user_id);

create policy "Users can insert their own revamp requests"
  on public.revamp_requests for insert
  with check (auth.uid() = user_id);

-- No user-facing update policy: status/payment/draft/admin_notes only
-- ever change via the service-role client (Paystack webhook, admin
-- actions), never directly by the user whose row it is.
