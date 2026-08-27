import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe";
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

  const hasBillingAccount = Boolean(profile?.stripe_customer_id);

  // Real invoice history from Stripe — no placeholder rows. If Stripe
  // isn't reachable (unconfigured key, network hiccup) we just show an
  // empty state rather than fail the whole page.
  let invoices: {
    id: string;
    description: string;
    date: string;
    amount: string;
    paid: boolean;
    url: string | null;
  }[] = [];

  if (profile?.stripe_customer_id) {
    try {
      const list = await stripe.invoices.list({
        customer: profile.stripe_customer_id,
        limit: 5,
      });
      invoices = list.data.map((inv) => ({
        id: inv.id ?? "",
        description:
          inv.lines.data[0]?.description ?? inv.description ?? "NoxTune charge",
        date: new Date(inv.created * 1000).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        amount: `$${(inv.amount_paid / 100).toFixed(2)}`,
        paid: inv.status === "paid",
        url: inv.hosted_invoice_url ?? null,
      }));
    } catch (error) {
      console.error("Failed to load invoices", error);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Billing</h1>
        <p className="mt-1 max-w-lg text-fg-muted">
          Buy credits or subscribe for a monthly allowance. Credits never expire.
        </p>
        {success && (
          <p className="mt-4 rounded-xl border border-brand-blue/30 bg-brand-blue/10 px-4 py-2.5 text-sm text-brand-blue-text">
            ✓ Payment successful — your credits should reflect below.
          </p>
        )}
        {canceled && (
          <p className="mt-4 rounded-xl border border-card-border px-4 py-2.5 text-sm text-fg-muted">
            Checkout canceled — no charge was made.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-8">
          <div
            className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-card-border-hi p-6 sm:flex-row sm:items-center"
            style={{
              backgroundImage:
                "linear-gradient(135deg, rgba(255,30,30,0.14), rgba(255,30,30,0.03))",
            }}
          >
            <div>
              <span className="text-xs font-bold uppercase tracking-wide text-fg-subtle">
                Credit balance
              </span>
              <div className="bg-gradient-to-r from-brand-red to-brand-red-light bg-clip-text text-[40px] font-extrabold leading-tight text-transparent">
                {creditBalance}
              </div>
              {activePlan && (
                <p className="mt-1 text-xs text-fg-subtle">
                  Subscribed: {activePlan.name} ({activePlan.monthlyCredits} credits/mo)
                </p>
              )}
            </div>
          </div>

          <BillingActions
            packs={CREDIT_PACKS}
            plans={SUBSCRIPTION_PLANS}
            currentPlanId={activePlan?.id ?? null}
            hasBillingAccount={hasBillingAccount}
          />

          <section>
            <h2 className="mb-3.5 text-[17px] font-bold">Invoice history</h2>
            {invoices.length === 0 ? (
              <div className="card-surface p-8 text-center text-sm text-fg-subtle">
                No invoices yet.
              </div>
            ) : (
              <div className="card-surface overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-card-border text-[11px] uppercase tracking-wide text-fg-subtle">
                      <th className="px-5 py-3 font-bold">Description</th>
                      <th className="px-5 py-3 font-bold">Date</th>
                      <th className="px-5 py-3 font-bold">Amount</th>
                      <th className="px-5 py-3 font-bold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((inv) => (
                      <tr key={inv.id} className="border-b border-card-border last:border-0">
                        <td className="px-5 py-3">
                          {inv.url ? (
                            <a href={inv.url} target="_blank" rel="noreferrer" className="hover:underline">
                              {inv.description}
                            </a>
                          ) : (
                            inv.description
                          )}
                        </td>
                        <td className="px-5 py-3 text-fg-muted">{inv.date}</td>
                        <td className="px-5 py-3 text-fg-muted">{inv.amount}</td>
                        <td className="px-5 py-3">
                          <span
                            className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                              inv.paid
                                ? "border-brand-blue/30 bg-brand-blue/10 text-brand-blue-text"
                                : "border-card-border-hi text-fg-muted"
                            }`}
                          >
                            {inv.paid ? "Paid" : "Open"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-4">
          <div
            className="rounded-2xl border border-card-border-hi p-6 text-center"
            style={{
              backgroundImage:
                "linear-gradient(135deg, rgba(47,111,235,0.16), rgba(47,111,235,0.04))",
            }}
          >
            <div className="text-[10px] uppercase tracking-wide text-fg-subtle">
              Ad space · 300×250
            </div>
            <p className="mt-2 text-xs text-fg-subtle">
              Reserved placement for sponsored content.
            </p>
          </div>

          <div
            className="rounded-2xl border border-card-border-hi p-5"
            style={{
              backgroundImage:
                "linear-gradient(135deg, rgba(47,111,235,0.14), rgba(47,111,235,0.03))",
            }}
          >
            <h4 className="mb-1.5 text-sm font-bold">Need help with billing?</h4>
            <p className="text-xs text-fg-subtle">
              Email support and we&apos;ll get back to you as soon as we can.
            </p>
            <a
              href="mailto:support@noxtune.equinox.app"
              className="mt-3 inline-block text-xs font-bold text-brand-blue-text"
            >
              Contact support →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
