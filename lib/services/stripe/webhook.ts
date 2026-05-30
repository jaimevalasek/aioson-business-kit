import type Stripe from "stripe";
import { getStripe } from "./client";
import { getSetting } from "../settings";

// Verifica a assinatura do webhook Stripe a partir do raw body (BR-02).
// constructEvent aplica tolerância de timestamp de 300s por padrão (BR-03).
export async function constructStripeEvent(
  rawBody: string,
  signature: string | null,
): Promise<Stripe.Event> {
  if (!signature) throw new Error("Assinatura Stripe ausente.");
  const secret = await getSetting("STRIPE_WEBHOOK_SECRET");
  if (!secret) throw new Error("STRIPE_WEBHOOK_SECRET não configurado.");
  const stripe = getStripe();
  return stripe.webhooks.constructEvent(rawBody, signature, secret);
}
