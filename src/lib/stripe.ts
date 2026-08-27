import Stripe from "stripe";

/**
 * Server-only Stripe client. Never import this in a Client Component —
 * the secret key must never reach the browser.
 */
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2026-08-26.dahlia",
  typescript: true,
});
