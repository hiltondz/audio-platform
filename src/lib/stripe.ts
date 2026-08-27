import Stripe from "stripe";

/**
 * Server-only Stripe client. Never import this in a Client Component —
 * the secret key must never reach the browser.
 *
 * Falls back to a placeholder key when STRIPE_SECRET_KEY isn't set yet
 * (e.g. `npm run build` before you've filled in .env.local) so the build
 * itself doesn't fail — the Stripe SDK only throws at construction time
 * if no key at all is passed. Any actual API call made with the
 * placeholder will fail with a clear 401 from Stripe at request time,
 * not a cryptic build error.
 */
export const stripe = new Stripe(
  process.env.STRIPE_SECRET_KEY || "sk_test_not_configured",
  {
    apiVersion: "2026-08-26.dahlia",
    typescript: true,
  },
);
