-- Phase 3: Stripe billing (credit packs + subscriptions).
-- Run this in the Supabase SQL editor on top of the earlier migrations.

-- ============================================================
-- grant_credits — the ONLY way credits are added by the Stripe webhook.
-- Unlike spend_credits/refund_credits (which trust auth.uid() and only
-- ever touch the calling user's own balance), this function takes an
-- explicit p_user_id because the webhook has no logged-in user session
-- — it's Stripe calling our server, not the browser. That's exactly why
-- this function is deliberately NOT granted to `authenticated`: only
-- the service-role key (used only by the webhook route, never exposed
-- to the browser) can call it. A regular user calling this directly
-- would let them mint themselves free credits.
--
-- p_stripe_event_id makes this safe to call more than once for the same
-- Stripe event (Stripe retries webhooks on timeout/error) — the same
-- event never grants credits twice.
-- ============================================================
create or replace function public.grant_credits(
  p_user_id uuid,
  p_amount integer,
  p_reason text,
  p_stripe_event_id text default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance integer;
begin
  if p_amount <= 0 then
    raise exception 'invalid_amount';
  end if;

  if p_stripe_event_id is not null and exists (
    select 1 from public.credits_ledger where stripe_event_id = p_stripe_event_id
  ) then
    select coalesce(sum(amount), 0) into v_balance
    from public.credits_ledger where user_id = p_user_id;
    return v_balance;
  end if;

  insert into public.credits_ledger (user_id, amount, reason, stripe_event_id)
  values (p_user_id, p_amount, p_reason, p_stripe_event_id);

  select coalesce(sum(amount), 0) into v_balance
  from public.credits_ledger where user_id = p_user_id;

  return v_balance;
end;
$$;

-- Belt-and-suspenders idempotency: even if two webhook deliveries for the
-- same event race each other past the check above, this unique index
-- makes the second insert fail rather than double-grant.
create unique index if not exists credits_ledger_stripe_event_id_key
  on public.credits_ledger (stripe_event_id)
  where stripe_event_id is not null;
