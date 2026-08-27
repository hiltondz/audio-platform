import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe";
import { findCreditPack, findSubscriptionPlan } from "@/lib/stripe-plans";

export const maxDuration = 30;

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const kind = body?.kind === "subscription" ? "subscription" : "pack";
  const id = typeof body?.id === "string" ? body.id : "";

  const selection =
    kind === "pack" ? findCreditPack(id) : findSubscriptionPlan(id);

  if (!selection) {
    return NextResponse.json({ error: "unknown_item" }, { status: 400 });
  }
  if (!selection.priceId) {
    // The matching STRIPE_PRICE_* env var hasn't been set yet.
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", user.id)
    .single();

  let customerId = profile?.stripe_customer_id ?? null;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      metadata: { supabase_user_id: user.id },
    });
    customerId = customer.id;

    await supabase
      .from("profiles")
      .update({ stripe_customer_id: customerId })
      .eq("id", user.id);
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: kind === "pack" ? "payment" : "subscription",
    line_items: [{ price: selection.priceId, quantity: 1 }],
    success_url: `${siteUrl}/dashboard/billing?success=1`,
    cancel_url: `${siteUrl}/dashboard/billing?canceled=1`,
    // Stripe's "Managed Payments" (merchant-of-record) is on by default for
    // new accounts and requires every product to carry a tax_code, which
    // ours don't. We handle our own tax situation, so opt this session out
    // rather than tagging every price with a Stripe tax code.
    managed_payments: { enabled: false },
    metadata: {
      user_id: user.id,
      kind,
      item_id: selection.id,
    },
    // Also stamp the subscription itself (not just the checkout session)
    // so future events tied to the subscription/invoice carry this too.
    ...(kind === "subscription"
      ? { subscription_data: { metadata: { user_id: user.id } } }
      : {}),
  });

  return NextResponse.json({ url: session.url });
}
