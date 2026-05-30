import { NextResponse } from "next/server";
import { getPublishedBySlug } from "@/lib/repositories/products";
import { createCheckoutSession } from "@/lib/services/stripe/checkout";
import { getSetting } from "@/lib/services/settings";

export async function POST(req: Request) {
  let slug = "";
  try {
    const body = await req.json();
    slug = String(body.slug ?? "");
  } catch {
    return NextResponse.json({ error: "Requisição inválida" }, { status: 400 });
  }

  const product = await getPublishedBySlug(slug);
  if (!product) {
    return NextResponse.json({ error: "Produto não encontrado" }, { status: 404 });
  }

  const appUrl = (await getSetting("APP_URL")) ?? "http://localhost:3000";
  try {
    const url = await createCheckoutSession({
      product,
      successUrl: `${appUrl}/apps/${product.slug}?success=1`,
      cancelUrl: `${appUrl}/apps/${product.slug}?canceled=1`,
    });
    return NextResponse.json({ url });
  } catch (e) {
    // STRIPE_SECRET_KEY ausente ou erro do Stripe → devolve mensagem amigável.
    return NextResponse.json({
      error: e instanceof Error ? e.message : "Erro ao iniciar o checkout.",
    });
  }
}
