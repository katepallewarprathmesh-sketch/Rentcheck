-- RentCheck v0.1 schema
-- Postgres 15+ / Supabase. All user-facing data is read-only to the public;
-- user submissions are insert-only and always land as 'pending'.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- localities
-- ---------------------------------------------------------------------------
create table if not exists public.localities (
  id uuid primary key default gen_random_uuid(),
  city text not null check (char_length(city) between 2 and 60),
  name text not null check (char_length(name) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  active boolean not null default true,
  intro text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- rental_observations
-- ---------------------------------------------------------------------------
create table if not exists public.rental_observations (
  id uuid primary key default gen_random_uuid(),
  locality_id uuid not null references public.localities(id) on delete restrict,
  bhk smallint not null check (bhk between 1 and 5),
  carpet_area_sqft integer not null check (carpet_area_sqft between 150 and 6000),
  furnishing text not null check (furnishing in ('unfurnished', 'semi-furnished', 'fully-furnished')),
  bathrooms smallint not null default 1 check (bathrooms between 1 and 6),
  parking boolean not null default false,
  monthly_rent integer not null check (monthly_rent between 2000 and 2000000),
  observed_on date not null default current_date check (observed_on >= date '2022-01-01' and observed_on <= current_date),
  verification_status text not null default 'pending' check (verification_status in ('pending', 'verified', 'rejected')),
  source_type text not null default 'user' check (source_type in ('manual', 'user')),
  building text,
  source_note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_obs_locality_bhk on public.rental_observations (locality_id, bhk);
create index if not exists idx_obs_observed_on on public.rental_observations (observed_on desc);

-- Duplicate detection: the same rent for the same flat on the same day is a dupe.
create unique index if not exists uniq_observation_natural_key
  on public.rental_observations (locality_id, bhk, carpet_area_sqft, furnishing, monthly_rent, observed_on);

-- ---------------------------------------------------------------------------
-- reports (saved estimates so /report/{id} is shareable)
-- ---------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  locality_id uuid references public.localities(id) on delete set null,
  input jsonb not null,
  result jsonb not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- waitlist
-- ---------------------------------------------------------------------------
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null check (position('@' in email) > 1),
  locality_id uuid references public.localities(id) on delete set null,
  consent boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists uniq_waitlist_email on public.waitlist (lower(email));

-- ---------------------------------------------------------------------------
-- feedback
-- ---------------------------------------------------------------------------
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references public.reports(id) on delete set null,
  vote text not null check (vote in ('positive', 'negative')),
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- events (first-party analytics; insert-only, never publicly readable)
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id bigint generated always as identity primary key,
  name text not null check (name in (
    'page_view', 'locality_selected', 'estimator_started', 'estimator_completed',
    'rent_estimate_generated', 'property_submitted', 'feedback_submitted', 'waitlist_signup'
  )),
  path text,
  props jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.localities enable row level security;
alter table public.rental_observations enable row level security;
alter table public.reports enable row level security;
alter table public.waitlist enable row level security;
alter table public.feedback enable row level security;
alter table public.events enable row level security;

drop policy if exists "read localities" on public.localities;
create policy "read localities" on public.localities
  for select using (true);

drop policy if exists "read observations" on public.rental_observations;
create policy "read observations" on public.rental_observations
  for select using (verification_status <> 'rejected');

drop policy if exists "insert observations" on public.rental_observations;
create policy "insert observations" on public.rental_observations
  for insert with check (verification_status = 'pending' and source_type = 'user');

drop policy if exists "read reports" on public.reports;
create policy "read reports" on public.reports
  for select using (true);

drop policy if exists "insert reports" on public.reports;
create policy "insert reports" on public.reports
  for insert with check (true);

drop policy if exists "insert waitlist" on public.waitlist;
create policy "insert waitlist" on public.waitlist
  for insert with check (consent = true);

drop policy if exists "insert feedback" on public.feedback;
create policy "insert feedback" on public.feedback
  for insert with check (report_id is not null);

drop policy if exists "insert events" on public.events;
create policy "insert events" on public.events
  for insert with check (true);

-- Explicit grants for the anon role (RLS still applies).
grant select on public.localities, public.rental_observations, public.reports to anon;
grant insert on public.rental_observations, public.reports, public.waitlist, public.feedback, public.events to anon;
grant usage on schema public to anon;
