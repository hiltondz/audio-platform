import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CREDIT_PACKS, SUBSCRIPTION_PLANS } from "@/lib/stripe-plans";
import { BillingActions } from "./billing-actions";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; canceled?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { success, canceled } = await searchParams;

  const [{ data: ledgerRows }, { data: subscription }, { data: profile }] =
    await Promise.all([
      supabase.from("credits_ledger").select("amount").eq("user_id", user.id),
      supabase
        .from("subscriptions")
        .select("plan, status, current_period_end")
        .eq("user_id", user.id)
        .eq("status", "active")
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("stripe_customer_id")
        .eq("id", user.id)
        .single(),
    ]);

  const creditBalance = (ledgerRows ?? []).reduce(
    (sum, row) => sum + row.amount,
    0,
  );

  const activePlan = subscription
    ? SUBSCRIPTION_PLANS.find((plan) => plan.id === subscription.plan)
    : null;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Billing
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Buy credits or subscribe for a monthly allowance.
        </p>
      </div>

      {success && (
        <p className="rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800 dark:border-green-900 dark:bg-green-950 dark:text-green-300">
          Payment successful — your credits should reflect below.
        </p>
      )}
      {canceled && (
        <p className="rounded-lg border border-zinc-200 px-4 py-2 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
          Checkout canceled — no charge was made.
        </p>
      )}

      <div className="grid max-w-sm gap-1 rounded-lg border border-zinc-200 p-5 dark:border-zinc-800">
        <span className="text-sm text-zinc-500">Credit balance</span>
        <span className="text-3xl font-semibold text-zinc-900 dark:text-zinc-50">
          {creditBalance}
        </span>
        {activePlan && (
          <span className="mt-1 text-sm text-zinc-500">
            Subscribed: {activePlan.name} ({activePlan.monthlyCredits}{" "}
            credits/mo)
          </span>
        )}
      </div>

      <BillingActions
        packs={CREDIT_PACKS}
        plans={SUBSCRIPTION_PLANS}
        currentPlanId={activePlan?.id ?? null}
        hasBillingAccount={Boolean(profile?.stripe_customer_id)}
      />
    </div>
  );
}
