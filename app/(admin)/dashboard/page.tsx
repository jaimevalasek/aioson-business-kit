import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/dates";
import { statusPill } from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [salesAgg, activeSubs, activeLicenses, pendingLicenses, failedEvents, recentEvents] =
    await Promise.all([
      prisma.order.aggregate({
        _sum: { amount: true },
        where: { status: "paid", createdAt: { gte: monthStart } },
      }),
      prisma.subscription.count({ where: { status: "active" } }),
      prisma.license.count({ where: { status: "active" } }),
      prisma.license.count({ where: { status: "pending" } }),
      prisma.aiosonOutboundEvent.count({ where: { syncStatus: "failed" } }),
      prisma.aiosonOutboundEvent.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    ]);

  const monthSales = salesAgg._sum.amount ?? 0;
  const commission = Math.round(monthSales * 0.1);

  const stats: { eyebrow: string; value: string; foot: string; variant?: string }[] = [
    { eyebrow: "Vendas do mês", value: formatMoney(monthSales), foot: "Pagamentos confirmados", variant: "gold" },
    { eyebrow: "Assinaturas ativas", value: String(activeSubs), foot: "Recorrências vigentes", variant: "teal" },
    { eyebrow: "Licenças ativas", value: String(activeLicenses), foot: "Sincronizadas com o aioson.com" },
    { eyebrow: "Eventos com erro", value: String(failedEvents), foot: failedEvents ? "Veja em Eventos de sync" : "Outbox sem falhas", variant: "violet" },
    { eyebrow: "Comissão estimada", value: formatMoney(commission), foot: "10% das vendas do mês", variant: "gold" },
  ];

  return (
    <>
      <div className="ao-page-header">
        <div className="ao-page-header-row">
          <div className="ao-page-header-copy">
            <p className="ao-page-header-eyebrow">Visão geral</p>
            <h1 className="ao-page-header-title">Dashboard</h1>
            <p className="ao-page-header-desc">
              Vendas, assinaturas, licenças e comissão — o pulso da sua loja.
            </p>
          </div>
        </div>
      </div>

      <div className="ao-stat-grid">
        {stats.map((s) => (
          <div key={s.eyebrow} className={`ao-stat-card${s.variant ? ` ao-stat-card--${s.variant}` : ""}`}>
            <div className="ao-stat-card-row">
              <span className="ao-stat-card-eyebrow">{s.eyebrow}</span>
            </div>
            <span className="ao-stat-card-value">{s.value}</span>
            <span className="ao-stat-card-foot">{s.foot}</span>
          </div>
        ))}
      </div>

      {pendingLicenses > 0 ? (
        <div className="ao-card" style={{ marginTop: "20px" }}>
          <div className="ao-card-head">
            <div>
              <h2 className="ao-card-title">{pendingLicenses} licença(s) pendente(s)</h2>
              <p className="ao-card-sub">Aguardando confirmação do aioson.com (sync em andamento).</p>
            </div>
            <Link href="/licenses" className="ao-btn-ghost">Ver licenças</Link>
          </div>
        </div>
      ) : null}

      <div className="ao-card" style={{ marginTop: "20px" }}>
        <div className="ao-card-head">
          <div>
            <h2 className="ao-card-title">Eventos recentes</h2>
            <p className="ao-card-sub">Últimos eventos enviados ao aioson.com.</p>
          </div>
          <Link href="/events" className="ao-btn-ghost">Ver todos</Link>
        </div>
        {recentEvents.length === 0 ? (
          <p className="ao-help">Nenhum evento ainda.</p>
        ) : (
          <table className="ao-table">
            <thead>
              <tr>
                <th>Evento</th>
                <th>Status</th>
                <th>Quando</th>
              </tr>
            </thead>
            <tbody>
              {recentEvents.map((ev) => (
                <tr key={ev.id}>
                  <td className="mono">{ev.eventType}</td>
                  <td>
                    <span className={`ao-status ao-status--${statusPill(ev.syncStatus)}`}>
                      {ev.syncStatus}
                    </span>
                  </td>
                  <td className="mono">{formatDate(ev.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
