import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { statusPill } from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function SubscriptionsPage() {
  const subscriptions = await prisma.subscription.findMany({
    orderBy: { createdAt: "desc" },
    include: { product: true, customer: true },
  });

  return (
    <>
      <div className="ao-page-header">
        <div className="ao-page-header-row">
          <div className="ao-page-header-copy">
            <p className="ao-page-header-eyebrow">Vendas</p>
            <h1 className="ao-page-header-title">Assinaturas</h1>
            <p className="ao-page-header-desc">Recorrências mensais e anuais dos seus produtos.</p>
          </div>
        </div>
      </div>

      {subscriptions.length === 0 ? (
        <div className="ao-empty">
          <div className="ao-empty-title">Nenhuma assinatura ainda</div>
          <p className="ao-empty-desc">Assinaturas aparecem aqui após a primeira venda recorrente.</p>
        </div>
      ) : (
        <div className="ao-table-wrap">
          <table className="ao-table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Produto</th>
                <th>Status</th>
                <th>Próx. cobrança</th>
                <th>Cancela no fim?</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.map((s) => (
                <tr key={s.id}>
                  <td className="mono">{s.customer.email}</td>
                  <td>{s.product.name}</td>
                  <td>
                    <span className={`ao-status ao-status--${statusPill(s.status)}`}>{s.status}</span>
                  </td>
                  <td className="mono">{formatDate(s.currentPeriodEnd)}</td>
                  <td>{s.cancelAtPeriodEnd ? "Sim" : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
