import Stripe from "stripe";
import { env } from "@/lib/env";

// Init do SDK Stripe — fonte única (shared-decisions.md, Lane 0).
// As lanes de checkout (A) e webhook (B) consomem este client.
let cached: Stripe | null = null;

export function getStripe(): Stripe {
  if (!env.STRIPE_SECRET_KEY) {
    throw new Error(
      "STRIPE_SECRET_KEY ausente — configure em Configurações ou no .env.",
    );
  }
  if (!cached) {
    cached = new Stripe(env.STRIPE_SECRET_KEY);
  }
  return cached;
}
