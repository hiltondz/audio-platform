import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";
import { findCreditPack, findSubscriptionPlanByPriceId } from "@/lib/stripe-plans";

export const maxDuration = 30;

// Note on design: newer Stripe API versions moved current_period_start/end
// off the Subscription object and onto each SubscriptionItem, and also
// restructured how an Invoice links back to its subscription. Rather than
// depend on those Invoice fields, we grant subscription credits directly
// off customer.subscription.created/updated — Stripe fires .updated on
// every renewal with a new current_period_start/end on the item, so this
// is simpler and one less API surface to break on a future Stripe update.

export async function POST(request: Request) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "missing_signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch (error) {
    console.error("Stripe webhook signature verification failed", error);
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  const supabase = createAdminClient();

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;

        if (session.mode === "payment") {
          const userId = session.metadata?.user_id;
          const itemId = session.metadata?.item_id;
          const pack = itemId ? findCreditPack(itemId) : undefined;

          if (userId && pack) {
            await supabase.rpc("grant_credits", {
              p_user_id: userId,
              p_amount: pack.credits,
              p_reason: "stripe_pack_purchase",
              p_stripe_event_id: event.id,
            });
          } else {
            console.error("checkout.session.completed missing user_id/pack", {
              userId,
              itemId,
            });
          }
        }
        // mode === "subscription" is handled by customer.subscription.created
        // below, once the subscription object (with its billing period) exists.
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        await syncSubscriptionAndGrantCredits(subscription);
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        await supabase
          .from("subscriptions")
          .update({
            status: "canceled",
            updated_at: new Date().toISOString(),
          })
          .eq("stripe_subscription_id", subscription.id);
        break;
      }

      default:
        break;
    }
  } catch (error) {
    console.error(`Stripe webhook handler failed for ${event.type}`, error);
    return NextResponse.json({ error: "handler_failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });

  async function syncSubscriptionAndGrantCredits(subscription: Stripe.Subscription) {
    const item = subscription.items.data[0];
    if (!item) return;

    const plan = findSubscriptionPlanByPriceId(item.price.id);
    const periodEndMs = item.current_period_end * 1000;
    const periodEndIso = new Date(periodEndMs).toISOString();

    let userId = subscription.metadata?.user_id as string | undefined;
    const customerId =
      typeof subscription.customer === "string"
        ? subscription.customer
        : subscription.customer.id;

    if (!userId) {
      // Fallback for a subscription created outside our checkout flow
      // (e.g. directly in the Stripe dashboard) — resolve via the
      // customer <-> profile link instead.
      const { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("stripe_customer_id", customerId)
        .maybeSingle();
      userId = profile?.id;
    }

    const { data: existing } = await supabase
      .from("subscriptions")
      .select("current_period_end")
      .eq("stripe_subscription_id", subscription.id)
      .maybeSingle();

    await supabase.from("subscriptions").upsert(
      {
        user_id: userId,
        stripe_subscription_id: subscription.id,
        status: subscription.status,
        plan: plan?.id ?? "unknown",
        current_period_end: periodEndIso,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "stripe_subscription_id" },
    );

    const previousPeriodEndMs = existing?.current_period_end
      ? new Date(existing.current_period_end).getTime()
      : null;
    const isNewBillingPeriod = previousPeriodEndMs !== periodEndMs;

    if (isNewBillingPeriod && userId && plan && subscription.status === "active") {
      await supabase.rpc("grant_credits", {
        p_user_id: userId,
        p_amount: plan.monthlyCredits,
        p_reason: "stripe_subscription_credits",
        // Keyed to this subscription + this specific billing period, not
        // to Stripe's event id — that's what actually needs to be unique
        // (one grant per subscription per period), regardless of how many
        // separate Stripe events happen to reference that same period.
        p_stripe_event_id: `sub_${subscription.id}_period_${item.current_period_start}`,
      });
    }
  }
}
