import type Stripe from "stripe";
import { getStripe } from "./client";

export type CheckoutProduct = {
  id: number;
  name: string;
  slug: string;
  aiosonAppId: string;
  priceAmount: number;
  currency: string;
  pricingModel: string;
  stripePriceId: string | null;
};

// Cria a Stripe Checkout Session (compra única → payment; mensal/anual → subscription).
export async function createCheckoutSession(opts: {
  product: CheckoutProduct;
  successUrl: string;
  cancelUrl: string;
}): Promise<string> {
  const stripe = getStripe();
  const { product } = opts;
  const isSubscription = product.pricingModel !== "one_time";

  let lineItem: Stripe.Checkout.SessionCreateParams.LineItem;
  if (product.stripePriceId) {
    lineItem = { price: product.stripePriceId, quantity: 1 };
  } else {
    const priceData: Stripe.Checkout.SessionCreateParams.LineItem.PriceData = {
      currency: product.currency.toLowerCase(),
      unit_amount: product.priceAmount,
      product_data: { name: product.name },
    };
    if (isSubscription) {
      priceData.recurring = {
        interval: product.pricingModel === "yearly" ? "year" : "month",
      };
    }
    lineItem = { quantity: 1, price_data: priceData };
  }

  const session = await stripe.checkout.sessions.create({
    mode: isSubscription ? "subscription" : "payment",
    line_items: [lineItem],
    success_url: opts.successUrl,
    cancel_url: opts.cancelUrl,
    metadata: {
      product_id: String(product.id),
      product_slug: product.slug,
      aioson_app_id: product.aiosonAppId,
    },
  });

  if (!session.url) throw new Error("Stripe não retornou a URL do checkout.");
  return session.url;
}
