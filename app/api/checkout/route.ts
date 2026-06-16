import { NextResponse } from "next/server";
import { getPublishedBySlug } from "@/lib/repositories/products";
import { createCheckoutSession } from "@/lib/services/stripe/checkout";
import { getSetting } from "@/lib/services/settings";
import { getStorePrice } from "@/lib/services/aioson-client";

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

  // BR-01 (app-licensing-revenue-share Fase 5): o preço cobrado vem da FONTE ÚNICA
  // (aioson.com), não do que o kit guardou — assim loja e checkout nunca divergem
  // e o repasse de 10% bate com o preço listado. Força price_data com o valor
  // canônico (ignora stripePriceId, que poderia estar defasado). Se o aioson.com
  // estiver inacessível, cai pro preço local pra não travar a venda.
  let pricedProduct = product;
  const canonical = await getStorePrice(product.aiosonAppId);
  if (canonical.ok) {
    // Fonte respondeu (M-03/SF-alrs-03 do kit): exigir que o app seja MESMO pago na
    // loja, com preço > 0. Senão recusa — não vende ao preço local divergindo da loja.
    if (canonical.data.visibility !== "PAID" || !canonical.data.priceInCents || canonical.data.priceInCents <= 0) {
      return NextResponse.json(
        {
          error:
            "Este app não está configurado como pago na loja (aioson.com). Ajuste visibilidade/preço lá antes de vender.",
        },
        { status: 409 },
      );
    }
    pricedProduct = {
      ...product,
      priceAmount: canonical.data.priceInCents,
      stripePriceId: null,
    };
  } else {
    // Fonte inacessível (rede/indisponibilidade): cai pro preço local pra não travar a
    // venda numa indisponibilidade transitória. Tradeoff de produto (fail-open no outage).
    console.warn(
      `[checkout] preço canônico do aioson.com indisponível p/ "${product.aiosonAppId}" (${canonical.error}) — usando preço local.`,
    );
  }

  const appUrl = (await getSetting("APP_URL")) ?? "http://localhost:3000";
  try {
    const url = await createCheckoutSession({
      product: pricedProduct,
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
