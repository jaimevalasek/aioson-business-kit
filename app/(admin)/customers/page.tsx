import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const customers = await prisma.customer.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { orders: true, subscriptions: true, licenses: true } } },
  });

  return (
    <>
      <div className="ao-page-header">
        <div className="ao-page-header-row">
          <div className="ao-page-header-copy">
            <p className="ao-page-header-eyebrow">Vendas</p>
            <h1 className="ao-page-header-title">Clientes</h1>
            <p className="ao-page-header-desc">Compradores criados a partir dos pagamentos do Stripe.</p>
          </div>
        </div>
      </div>

      {customers.length === 0 ? (
        <div className="ao-empty">
          <div className="ao-empty-title">Nenhum cliente ainda</div>
          <p className="ao-empty-desc">Clientes aparecem aqui quando o primeiro pagamento é confirmado.</p>
        </div>
      ) : (
        <div className="ao-table-wrap">
          <table className="ao-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th className="num">Compras</th>
                <th className="num">Assinaturas</th>
                <th className="num">Licenças</th>
                <th>Desde</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td>{c.name ?? "—"}</td>
                  <td className="mono">{c.email}</td>
                  <td className="num">{c._count.orders}</td>
                  <td className="num">{c._count.subscriptions}</td>
                  <td className="num">{c._count.licenses}</td>
                  <td className="mono">{formatDate(c.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
