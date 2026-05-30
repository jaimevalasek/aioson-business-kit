import { notFound } from "next/navigation";
import { getPublishedBySlug } from "@/lib/repositories/products";
import { formatMoney } from "@/lib/money";
import { PRICING_LABEL } from "@/lib/labels";
import { CheckoutButton } from "@/components/public/CheckoutButton";
import { IconActivity, IconKey, IconPlug } from "@/components/icons";

export const dynamic = "force-dynamic";

const INTERVAL_SUFFIX: Record<string, string> = {
  one_time: "",
  monthly: "/mês",
  yearly: "/ano",
};

export default async function SalePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ success?: string; canceled?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const product = await getPublishedBySlug(slug);
  if (!product) notFound();

  const cta = product.pricingModel === "one_time" ? "Comprar agora" : "Assinar agora";

  return (
    <main className="sale-shell">
      {sp.success ? (
        <div className="sale-banner sale-banner--ok">
          Pagamento concluído! Você receberá a licença e o link de ativação no aioson-play.
        </div>
      ) : null}
      {sp.canceled ? (
        <div className="sale-banner sale-banner--warn">
          Checkout cancelado — você pode tentar novamente quando quiser.
        </div>
      ) : null}

      <section className="sale-hero">
        <div>
          <p className="sale-eyebrow">{product.aiosonAppId}</p>
          <h1>{product.name}</h1>
          {product.description ? (
            <p className="sale-hero-desc">{product.description}</p>
          ) : null}
          <div className="sale-signals">
            <span className="sale-chip">Licença oficial AIOSON</span>
            <span className="sale-chip">Ativação no aioson-play</span>
            <span className="sale-chip">Pagamento via Stripe</span>
          </div>
        </div>

        <aside className="ao-plan-card ao-plan-card--featured">
          <span className="ao-plan-card-name">{PRICING_LABEL[product.pricingModel]}</span>
          <div className="ao-plan-card-price">
            {formatMoney(product.priceAmount, product.currency)}
            <small>{INTERVAL_SUFFIX[product.pricingModel]}</small>
          </div>
          <CheckoutButton slug={product.slug} label={cta} />
          <ul className="ao-plan-card-features">
            <li>Acesso ao app no ecossistema AIOSON</li>
            <li>Licença sincronizada automaticamente</li>
            <li>Suporte direto do desenvolvedor</li>
          </ul>
        </aside>
      </section>

      <section className="terminal-card">
        <div className="terminal-head">
          <div className="terminal-dots">
            <span />
            <span />
            <span />
          </div>
          <span className="terminal-title">aioson-play · ativar licença</span>
        </div>
        <pre className="terminal-body">{`$ aioson-play install ${product.aiosonAppId}
✓ licença verificada
✓ app instalado e pronto para uso`}</pre>
      </section>

      <section className="site-section">
        <header className="site-section-header">
          <p className="sale-eyebrow">Perguntas frequentes</p>
          <h2 className="site-section-title">Como funciona</h2>
        </header>
        <div className="concepts-list">
          <div className="concept-row" data-tone="teal">
            <span className="concept-icon">
              <IconKey />
            </span>
            <div className="concept-body">
              <div className="concept-title">Recebo a licença na hora?</div>
              <p className="concept-desc">
                Assim que o pagamento é confirmado, sua licença é registrada no aioson.com
                e fica disponível para ativação no aioson-play.
              </p>
            </div>
          </div>
          <div className="concept-row">
            <span className="concept-icon">
              <IconPlug />
            </span>
            <div className="concept-body">
              <div className="concept-title">Como ativo o app?</div>
              <p className="concept-desc">
                Abra o aioson-play, faça login e instale o app com a sua licença — sem
                configuração manual.
              </p>
            </div>
          </div>
          <div className="concept-row" data-tone="violet">
            <span className="concept-icon">
              <IconActivity />
            </span>
            <div className="concept-body">
              <div className="concept-title">E se eu precisar de suporte?</div>
              <p className="concept-desc">
                O desenvolvedor deste app oferece suporte direto pelos canais informados
                após a compra.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer
        style={{
          borderTop: "1px solid var(--border)",
          marginTop: "32px",
          paddingTop: "18px",
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
          color: "var(--muted)",
          fontSize: "0.82rem",
        }}
      >
        <span>{product.name}</span>
        <span style={{ fontFamily: "var(--font-mono)" }}>powered by aioson</span>
      </footer>
    </main>
  );
}
