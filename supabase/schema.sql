-- Initial schema for the AI Audio, Speech & Video Platform.
-- Run this once in the Supabase SQL editor (Project → SQL Editor → New query)
-- after creating your Supabase project.

-- ============================================================
-- profiles — one row per auth user, extends Supabase's built-in
-- auth.users table with app-specific fields.
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  plan text not null default 'free' check (plan in ('free', 'pro', 'studio')),
  stripe_customer_id text unique,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Automatically create a profile row when a new user signs up.
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- credits_ledger — every credit grant/spend is a row here, so the
-- balance is always derivable and auditable. Never update a balance
-- column directly; insert a new ledger row instead.
-- ============================================================
create table if not exists public.credits_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null, -- positive = grant/purchase, negative = spend
  reason text not null, -- e.g. 'signup_bonus', 'tts_generation', 'stripe_purchase', 'subscription_renewal'
  job_id bigint, -- nullable link to the job that spent these credits
  stripe_event_id text, -- nullable, for idempotency on webhook-driven grants
  created_at timestamptz not null default now()
);

alter table public.credits_ledger enable row level security;

create policy "Users can view their own ledger"
  on public.credits_ledger for select
  using (auth.uid() = user_id);

-- Inserts to the ledger happen only from server-side code using the
-- service-role key (API routes, Stripe webhook, worker) — no insert
-- policy is granted to authenticated/anon roles on purpose.

create index if not exists credits_ledger_user_id_idx on public.credits_ledger(user_id);

-- ============================================================
-- subscriptions — mirrors the Stripe subscription for quick reads
-- without calling the Stripe API on every page load.
-- ============================================================
create table if not exists public.subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  stripe_subscription_id text unique not null,
  status text not null, -- 'active', 'past_due', 'canceled', etc. (mirrors Stripe's status)
  plan text not null,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;

create policy "Users can view their own subscription"
  on public.subscriptions for select
  using (auth.uid() = user_id);

-- ============================================================
-- jobs — one row per async operation (TTS, STT, conversion,
-- separation). The worker polls/consumes these and updates status.
-- ============================================================
create table if not exists public.jobs (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('tts', 'stt', 'convert', 'separate')),
  status text not null default 'queued' check (status in ('queued', 'processing', 'completed', 'failed')),
  input_params jsonb not null default '{}'::jsonb, -- voice id, speed, target format, etc.
  error_message text,
  credits_spent integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.jobs enable row level security;

create policy "Users can view their own jobs"
  on public.jobs for select
  using (auth.uid() = user_id);

create index if not exists jobs_user_id_idx on public.jobs(user_id);
create index if not exists jobs_status_idx on public.jobs(status);

-- Enable Realtime on jobs so the dashboard can subscribe to status
-- changes instead of polling. (Also toggle this on in the Supabase
-- dashboard: Database → Replication → supabase_realtime → jobs.)
alter publication supabase_realtime add table public.jobs;

-- ============================================================
-- media_assets — input and output files for a job. Points at
-- objects in Supabase Storage, not the file bytes themselves.
-- ============================================================
create table if not exists public.media_assets (
  id bigint generated always as identity primary key,
  job_id bigint not null references public.jobs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('input', 'output')),
  storage_path text not null, -- path within the 'media' storage bucket
  label text, -- e.g. 'vocals', 'instrumental', 'drums', 'bass', or null for a single output
  mime_type text,
  size_bytes bigint,
  created_at timestamptz not null default now()
);

alter table public.media_assets enable row level security;

create policy "Users can view their own media assets"
  on public.media_assets for select
  using (auth.uid() = user_id);

create index if not exists media_assets_job_id_idx on public.media_assets(job_id);

-- ============================================================
-- voices — the voice catalog shown in the TTS voice picker.
-- Seed this from the ElevenLabs voices list; readable by everyone.
-- ============================================================
create table if not exists public.voices (
  id text primary key, -- ElevenLabs voice id
  name text not null,
  description text,
  preview_url text,
  is_premium boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.voices enable row level security;

create policy "Anyone can view the voice catalog"
  on public.voices for select
  using (true);

-- ============================================================
-- Storage bucket for uploads and generated outputs.
-- Files are private by default; the app issues short-lived signed
-- URLs for preview/download rather than making the bucket public.
-- ============================================================
insert into storage.buckets (id, name, public)
values ('media', 'media', false)
on conflict (id) do nothing;

create policy "Users can access their own files in the media bucket"
  on storage.objects for select
  using (bucket_id = 'media' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Users can upload to their own folder in the media bucket"
  on storage.objects for insert
  with check (bucket_id = 'media' and auth.uid()::text = (storage.foldername(name))[1]);
