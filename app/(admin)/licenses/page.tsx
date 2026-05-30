import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { statusPill } from "@/lib/labels";
import { resyncLicense } from "@/lib/services/licenses-actions";

export const dynamic = "force-dynamic";

export default async function LicensesPage() {
  const licenses = await prisma.license.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      product: true,
      customer: true,
      outboundEvents: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  return (
    <>
      <div className="ao-page-header">
        <div className="ao-page-header-row">
          <div className="ao-page-header-copy">
            <p className="ao-page-header-eyebrow">Vendas</p>
            <h1 className="ao-page-header-title">Licenças</h1>
            <p className="ao-page-header-desc">
              Licenças emitidas pelo aioson.com. <code>pending</code> = aguardando sync.
            </p>
          </div>
        </div>
      </div>

      {licenses.length === 0 ? (
        <div className="ao-empty">
          <div className="ao-empty-title">Nenhuma licença ainda</div>
          <p className="ao-empty-desc">Cada compra cria uma licença, sincronizada com o aioson.com.</p>
        </div>
      ) : (
        <div className="ao-table-wrap">
          <table className="ao-table">
            <thead>
              <tr>
                <th>App</th>
                <th>Cliente</th>
                <th>License key</th>
                <th>Status</th>
                <th>Sync</th>
                <th>Expira</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {licenses.map((l) => {
                const sync = l.outboundEvents[0]?.syncStatus;
                return (
                  <tr key={l.id}>
                    <td className="mono">{l.aiosonAppId}</td>
                    <td className="mono">{l.customer.email}</td>
                    <td className="mono">{l.licenseKey ?? "—"}</td>
                    <td>
                      <span className={`ao-status ao-status--${statusPill(l.status)}`}>{l.status}</span>
                    </td>
                    <td>
                      {sync ? (
                        <span className={`ao-status ao-status--${statusPill(sync)}`}>{sync}</span>
                      ) : (
                        <span className="mono" style={{ color: "var(--muted)" }}>—</span>
                      )}
                    </td>
                    <td className="mono">{formatDate(l.expiresAt)}</td>
                    <td>
                      <form action={resyncLicense.bind(null, l.id)}>
                        <button type="submit" className="ao-btn-ghost">Re-sincronizar</button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
