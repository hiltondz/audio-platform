-- Phase 2: atomic credit spending + a signup bonus.
-- Run this in the Supabase SQL editor on top of schema.sql.

-- ============================================================
-- spend_credits — the ONLY way credits should ever be deducted.
-- Runs as the calling user (auth.uid()), so a client can never spend
-- someone else's credits. Uses an advisory lock keyed to the user so
-- two simultaneous requests (e.g. two browser tabs) can't both read
-- the same balance and both succeed, overdrawing the account.
-- ============================================================
create or replace function public.spend_credits(
  p_amount integer,
  p_reason text,
  p_job_id bigint default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_balance integer;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;
  if p_amount <= 0 then
    raise exception 'invalid_amount';
  end if;

  -- Serializes concurrent spends for the same user within this transaction.
  perform pg_advisory_xact_lock(hashtext(v_user_id::text));

  select coalesce(sum(amount), 0) into v_balance
  from public.credits_ledger
  where user_id = v_user_id;

  if v_balance < p_amount then
    raise exception 'insufficient_credits';
  end if;

  insert into public.credits_ledger (user_id, amount, reason, job_id)
  values (v_user_id, -p_amount, p_reason, p_job_id);

  return v_balance - p_amount;
end;
$$;

grant execute on function public.spend_credits(integer, text, bigint) to authenticated;

-- ============================================================
-- refund_credits — used when a paid-for job fails after credits were
-- already spent (e.g. ElevenLabs errors out mid-generation).
-- ============================================================
create or replace function public.refund_credits(
  p_amount integer,
  p_reason text,
  p_job_id bigint default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_balance integer;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  insert into public.credits_ledger (user_id, amount, reason, job_id)
  values (v_user_id, p_amount, p_reason, p_job_id);

  select coalesce(sum(amount), 0) into v_balance
  from public.credits_ledger
  where user_id = v_user_id;

  return v_balance;
end;
$$;

grant execute on function public.refund_credits(integer, text, bigint) to authenticated;

-- ============================================================
-- Give every new signup a starter credit balance so the free tier
-- has something to try TTS/STT with. Replaces the Phase 1 version of
-- this trigger function to also seed the ledger.
-- ============================================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);

  insert into public.credits_ledger (user_id, amount, reason)
  values (new.id, 20, 'signup_bonus');

  return new;
end;
$$ language plpgsql security definer set search_path = public;
