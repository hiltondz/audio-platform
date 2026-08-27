# Audio Platform

TTS, STT, media conversion, and vocal separation, with accounts, credits,
and subscriptions. Phase 1 built the foundation (auth, schema, dashboard
shell). Phase 2 adds the first real features: text-to-speech and
speech-to-text, both via ElevenLabs.

## Stack

Next.js (App Router) · React · Tailwind CSS · Supabase (Postgres, Auth,
Storage) · Stripe · ElevenLabs · Vercel.

## 1. Create a Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL Editor, run everything in `supabase/schema.sql`. This creates
   the `profiles`, `credits_ledger`, `subscriptions`, `jobs`,
   `media_assets`, and `voices` tables, their Row Level Security policies,
   a private `media` storage bucket, and the `spend_credits`/
   `refund_credits` functions the app uses to move credits safely.
3. If you already ran an earlier version of `schema.sql` (Phase 1), instead
   run `supabase/migrations/0002_credits_and_signup_bonus.sql` — it adds
   just what's new (the credit functions and a signup bonus) without
   re-running everything else.
4. In **Database → Replication**, confirm the `jobs` table is added to the
   `supabase_realtime` publication (the schema script does this, but it's
   worth checking) — the dashboard will use this later for live job status.
5. Grab your Project URL from the **Connect** panel (top of the project
   page → choose Next.js), and your Publishable and Secret keys from
   **Project Settings → API Keys**.

## 2. Get an ElevenLabs API key

1. Create an account at [elevenlabs.io](https://elevenlabs.io).
2. Grab your API key from your profile settings.

## 3. Set up local environment variables

```bash
cp .env.example .env.local
```

Fill in the three Supabase values and `ELEVENLABS_API_KEY`. Stripe and the
vocal-separation key can stay blank until those later phases.

## 4. Run it locally

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`, sign up (confirm the email Supabase sends),
and log in. New accounts start with 20 free credits. From the dashboard,
try **Text to speech** (type something, pick a voice, generate) and
**Speech to text** (upload a short audio clip under 20MB).

## 5. Deploy

1. Push this repo to GitHub.
2. Import it into [Vercel](https://vercel.com/new) (or redeploy, if you
   already did this in Phase 1 — Vercel picks up the new code automatically
   on the next push).
3. Make sure `ELEVENLABS_API_KEY` is added alongside the Supabase values in
   the Vercel project's **Settings → Environment Variables**.

## What's here vs. what's next

Built so far: project scaffold, Supabase auth, database schema, a credit
ledger with atomic spend/refund, a dashboard shell, and working TTS/STT
backed by ElevenLabs.

Not yet built: media conversion, vocal separation, Stripe billing (credit
purchases and subscriptions), the background job queue/worker, and the
free-tier/ads layer. TTS and STT run directly in a Vercel function because
they're fast enough to finish within one request — conversion and vocal
separation won't be, which is why those wait for the Phase 4 worker. See
the build plan artifact for the full phase breakdown.

### A note on STT credit pricing

We don't know an uploaded file's duration until ElevenLabs transcribes it,
so the app pre-charges a deliberately generous estimate based on file size
(assuming a low bitrate, so the estimate almost always overshoots), then
refunds the difference once the real duration comes back. You'll usually
see a slightly lower charge appear right after a transcription finishes.

## Project structure

```
src/
  app/
    page.tsx                 # Landing page
    login/, signup/          # Auth forms (Supabase email/password)
    dashboard/
      page.tsx                 # Shell: credit balance + links to tools
      tts/                      # Text-to-speech tool
      stt/                      # Speech-to-text tool
    api/
      voices/route.ts           # Lists ElevenLabs voices for the picker
      tts/route.ts               # Generates speech, spends credits, stores output
      stt/route.ts                # Transcribes audio, spends/refunds credits
    actions/auth.ts            # Server action: logout
  lib/
    supabase/client.ts        # Browser Supabase client
    supabase/server.ts        # Server Supabase client + admin client
    stripe.ts                  # Server-only Stripe client (not wired up yet)
    elevenlabs.ts               # Server-only ElevenLabs client + credit pricing
  proxy.ts                     # Refreshes the Supabase session cookie (optimistic check only)
supabase/
  schema.sql                   # Full schema — run this for a fresh project
  migrations/
    0002_credits_and_signup_bonus.sql   # Incremental update for an existing project
```
