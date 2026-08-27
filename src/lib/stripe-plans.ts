// Pricing catalog. Dollar amounts here are just for display in the UI —
// the actual charge always comes from the Stripe Price object, so if you
// change a price in the Stripe dashboard, update `displayPrice` here to
// match (they're not read from Stripe automatically, to keep page loads
// fast and avoid an extra API call on every visit).
//
// Each `priceId` reads from an env var so swapping between Stripe test
// mode and live mode is just an env var change, never a code change.

export type CreditPack = {
  id: string;
  name: string;
  credits: number;
  displayPrice: string;
  priceId: string | undefined;
};

export type SubscriptionPlan = {
  id: string;
  name: string;
  monthlyCredits: number;
  displayPrice: string;
  priceId: string | undefined;
  blurb: string;
};

export const CREDIT_PACKS: CreditPack[] = [
  {
    id: "pack_starter",
    name: "Starter Pack",
    credits: 100,
    displayPrice: "$5",
    priceId: process.env.STRIPE_PRICE_PACK_STARTER,
  },
  {
    id: "pack_plus",
    name: "Plus Pack",
    credits: 500,
    displayPrice: "$20",
    priceId: process.env.STRIPE_PRICE_PACK_PLUS,
  },
  {
    id: "pack_pro",
    name: "Pro Pack",
    credits: 1500,
    displayPrice: "$50",
    priceId: process.env.STRIPE_PRICE_PACK_PRO,
  },
];

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: "sub_starter",
    name: "Starter",
    monthlyCredits: 300,
    displayPrice: "$9/mo",
    priceId: process.env.STRIPE_PRICE_SUB_STARTER,
    blurb: "For casual, regular use.",
  },
  {
    id: "sub_creator",
    name: "Creator",
    monthlyCredits: 1200,
    displayPrice: "$29/mo",
    priceId: process.env.STRIPE_PRICE_SUB_CREATOR,
    blurb: "For frequent creators.",
  },
  {
    id: "sub_pro",
    name: "Pro",
    monthlyCredits: 3500,
    displayPrice: "$79/mo",
    priceId: process.env.STRIPE_PRICE_SUB_PRO,
    blurb: "For heavy, daily use.",
  },
];

export function findCreditPack(id: string) {
  return CREDIT_PACKS.find((pack) => pack.id === id);
}

export function findSubscriptionPlan(id: string) {
  return SUBSCRIPTION_PLANS.find((plan) => plan.id === id);
}

export function findSubscriptionPlanByPriceId(priceId: string) {
  return SUBSCRIPTION_PLANS.find((plan) => plan.priceId === priceId);
}
