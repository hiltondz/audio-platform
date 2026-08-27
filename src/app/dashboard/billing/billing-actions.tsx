"use client";

import { useState } from "react";
import type { CreditPack, SubscriptionPlan } from "@/lib/stripe-plans";

export function BillingActions({
  packs,
  plans,
  currentPlanId,
  hasBillingAccount,
}: {
  packs: CreditPack[];
  plans: SubscriptionPlan[];
  currentPlanId: string | null;
  hasBillingAccount: boolean;
}) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function checkout(kind: "pack" | "subscription", id: string) {
    setPendingId(id);
    setError(null);

    const response = await fetch("/api/billing/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, id }),
    });

    const data = await response.json();

    if (!response.ok || !data.url) {
      setPendingId(null);
      setError(
        data.error === "not_configured"
          ? "This item isn't set up yet — its Stripe price ID is missing."
          : "Something went wrong starting checkout.",
      );
      return;
    }

    window.location.assign(data.url);
  }

  async function openPortal() {
    setPendingId("portal");
    setError(null);

    const response = await fetch("/api/billing/portal", { method: "POST" });
    const data = await response.json();

    if (!response.ok || !data.url) {
      setPendingId(null);
      setError("Couldn't open the billing portal.");
      return;
    }

    window.location.assign(data.url);
  }

  return (
    <div className="flex flex-col gap-8">
      {error && <p className="text-sm text-red-600">{error}</p>}

      {hasBillingAccount && (
        <button
          type="button"
          onClick={openPortal}
          disabled={pendingId !== null}
          className="self-start rounded-full border border-zinc-300 px-5 py-2 text-sm font-medium text-zinc-900 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-50"
        >
          {pendingId === "portal" ? "Opening..." : "Manage billing"}
        </button>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="font-medium text-zinc-900 dark:text-zinc-50">
          Credit packs
        </h2>
        <p className="text-sm text-zinc-500">
          One-time purchase, credits never expire.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {packs.map((pack) => (
            <div
              key={pack.id}
              className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-5 dark:border-zinc-800"
            >
              <span className="font-medium text-zinc-900 dark:text-zinc-50">
                {pack.name}
              </span>
              <span className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                {pack.displayPrice}
              </span>
              <span className="text-sm text-zinc-500">
                {pack.credits} credits
              </span>
              <button
                type="button"
                onClick={() => checkout("pack", pack.id)}
                disabled={pendingId !== null}
                className="mt-2 rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-zinc-900"
              >
                {pendingId === pack.id ? "Loading..." : "Buy"}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-medium text-zinc-900 dark:text-zinc-50">
          Subscriptions
        </h2>
        <p className="text-sm text-zinc-500">
          Credits refresh automatically every billing period.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {plans.map((plan) => {
            const isCurrent = plan.id === currentPlanId;
            return (
              <div
                key={plan.id}
                className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-5 dark:border-zinc-800"
              >
                <span className="font-medium text-zinc-900 dark:text-zinc-50">
                  {plan.name}
                </span>
                <span className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                  {plan.displayPrice}
                </span>
                <span className="text-sm text-zinc-500">
                  {plan.monthlyCredits} credits/mo
                </span>
                <span className="text-sm text-zinc-500">{plan.blurb}</span>
                <button
                  type="button"
                  onClick={() => checkout("subscription", plan.id)}
                  disabled={pendingId !== null || isCurrent}
                  className="mt-2 rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-zinc-900"
                >
                  {isCurrent
                    ? "Current plan"
                    : pendingId === plan.id
                      ? "Loading..."
                      : "Subscribe"}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
