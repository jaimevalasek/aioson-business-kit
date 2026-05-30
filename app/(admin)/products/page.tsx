import Link from "next/link";
import { listProducts } from "@/lib/repositories/products";
import { formatMoney } from "@/lib/money";
import { PRICING_LABEL, PRODUCT_STATUS_LABEL, statusPill } from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const products = await listProducts();

  return (
    <>
      <div className="ao-page-header">
        <div className="ao-page-header-row">
          <div className="ao-page-header-copy">
            <p className="ao-page-header-eyebrow">Catálogo</p>
            <h1 className="ao-page-header-title">Produtos</h1>
            <p className="ao-page-header-desc">
              Vincule apps do aioson.com a produtos vendáveis no seu domínio.
            </p>
          </div>
          <div className="ao-page-header-actions">
            <Link href="/products/new" className="ao-btn-ghost">Novo produto</Link>
          </div>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="ao-empty">
          <div className="ao-empty-title">Nenhum produto ainda</div>
          <p className="ao-empty-desc">
            Crie um produto vinculado a um app publicado no aioson.com para começar a vender.
          </p>
          <Link href="/products/new" className="ao-btn-ghost">Criar primeiro produto</Link>
        </div>
      ) : (
        <div className="ao-table-wrap">
          <table className="ao-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>App</th>
                <th>Modelo</th>
                <th className="num">Preço</th>
                <th>Status</th>
                <th>Página</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td className="mono">{p.aiosonAppId}</td>
                  <td>{PRICING_LABEL[p.pricingModel]}</td>
                  <td className="num">{formatMoney(p.priceAmount, p.currency)}</td>
                  <td>
                    <span className={`ao-status ao-status--${statusPill(p.status)}`}>
                      {PRODUCT_STATUS_LABEL[p.status]}
                    </span>
                  </td>
                  <td>
                    {p.status === "published" ? (
                      <Link href={`/apps/${p.slug}`} className="mono">/apps/{p.slug}</Link>
                    ) : (
                      <span className="mono" style={{ color: "var(--muted)" }}>—</span>
                    )}
                  </td>
                  <td>
                    <Link href={`/products/${p.id}`} className="ao-btn-ghost">Editar</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
