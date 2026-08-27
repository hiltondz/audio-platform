# Audio Platform

TTS, STT, media conversion, and vocal separation, with accounts, credits,
and subscriptions. This is the Phase 1 foundation: auth, database schema,
and a protected dashboard shell — no AI features wired in yet.

## Stack

Next.js (App Router) · React · Tailwind CSS · Supabase (Postgres, Auth,
Storage) · Stripe · Vercel.

## 1. Create a Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL Editor, run everything in `supabase/schema.sql`. This creates
   the `profiles`, `credits_ledger`, `subscriptions`, `jobs`,
   `media_assets`, and `voices` tables, their Row Level Security policies,
   and a private `media` storage bucket.
3. In **Database → Replication**, confirm the `jobs` table is added to the
   `supabase_realtime` publication (the schema script does this, but it's
   worth checking) — the dashboard will use this later for live job status.
4. Grab your keys from **Project Settings → API**: the Project URL, the
   `anon` public key, and the `service_role` key.

## 2. Set up local environment variables

```bash
cp .env.example .env.local
```

Fill in the Supabase values from step 1. The Stripe, ElevenLabs, and
vocal-separation keys can stay blank until you reach those build phases.

## 3. Run it locally

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`. Sign up with a real email address —
Supabase sends a confirmation link before the account can log in (you can
turn confirmation off in **Authentication → Providers → Email** while
developing, but leave it on for production).

## 4. Deploy

1. Push this repo to GitHub.
2. Import it into [Vercel](https://vercel.com/new).
3. Add the same environment variables from `.env.local` in the Vercel
   project's **Settings → Environment Variables**.
4. Deploy. Every push to `main` redeploys automatically; every pull
   request gets its own preview URL.

## What's here vs. what's next

This phase covers: project scaffold, Supabase auth (email/password),
database schema, and a dashboard shell that reads the signed-in user's
credit balance.

Not yet built: TTS/STT (ElevenLabs), media conversion, vocal separation,
Stripe billing, the background job queue/worker, and the free-tier/ads
layer. See the build plan artifact for the full phase breakdown and the
architecture reasoning (why conversion and separation need a separate
worker, not a Vercel function).

## Project structure

```
src/
  app/
    page.tsx              # Landing page
    login/, signup/        # Auth forms (Supabase email/password)
    dashboard/              # Protected shell (auth check + credit balance)
    actions/auth.ts         # Server action: logout
  lib/
    supabase/client.ts     # Browser Supabase client
    supabase/server.ts     # Server Supabase client + admin client
    stripe.ts               # Server-only Stripe client (not wired up yet)
  proxy.ts                  # Refreshes the Supabase session cookie (optimistic check only)
supabase/
  schema.sql                # Run this in the Supabase SQL editor
```
