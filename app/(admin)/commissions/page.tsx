import Link from "next/link";
import {
  getCurrentCommission,
  listCommissions,
  type CommissionInvoice,
} from "@/lib/services/aioson-client";
import { formatMoney } from "@/lib/money";
import { statusPill } from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function CommissionsPage() {
  const [current, history] = await Promise.all([
    getCurrentCommission(),
    listCommissions(),
  ]);

  return (
    <>
      <div className="ao-page-header">
        <div className="ao-page-header-row">
          <div className="ao-page-header-copy">
            <p className="ao-page-header-eyebrow">Aioson</p>
            <h1 className="ao-page-header-title">Comissões</h1>
            <p className="ao-page-header-desc">
              Comissão de 10% apurada pela Aioson sobre as vendas sincronizadas.
            </p>
          </div>
        </div>
      </div>

      {!current.ok ? (
        <div className="ao-empty">
          <div className="ao-empty-title">Sem conexão com o aioson.com</div>
          <p className="ao-empty-desc">
            {current.error} Configure a API key da Aioson para ver suas comissões.
          </p>
          <Link href="/settings" className="ao-btn-ghost">Ir para Configurações</Link>
        </div>
      ) : current.data ? (
        <CurrentInvoice invoice={current.data} />
      ) : (
        <div className="ao-empty">
          <div className="ao-empty-title">Nenhuma comissão no período</div>
          <p className="ao-empty-desc">Quando houver vendas sincronizadas, a fatura aparece aqui.</p>
        </div>
      )}

      {history.ok && history.data.length > 0 ? (
        <div className="ao-card" style={{ marginTop: "20px" }}>
          <div className="ao-card-head">
            <div>
              <h2 className="ao-card-title">Histórico</h2>
              <p className="ao-card-sub">Faturas anteriores.</p>
            </div>
          </div>
          <table className="ao-table">
            <thead>
              <tr>
                <th>Período</th>
                <th className="num">Vendas</th>
                <th className="num">Comissão</th>
                <th>Status</th>
                <th>Vencimento</th>
              </tr>
            </thead>
            <tbody>
              {history.data.map((inv) => (
                <tr key={inv.id}>
                  <td className="mono">{inv.period}</td>
                  <td className="num">{formatMoney(inv.sales_total, inv.currency)}</td>
                  <td className="num">{formatMoney(inv.commission_amount, inv.currency)}</td>
                  <td>
                    <span className={`ao-status ao-status--${statusPill(inv.status)}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="mono">{inv.due_date ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}

function CurrentInvoice({ invoice }: { invoice: CommissionInvoice }) {
  return (
    <div className="ao-card">
      <div className="ao-card-head">
        <div>
          <h2 className="ao-card-title">Fatura atual · {invoice.period}</h2>
          <p className="ao-card-sub">Comissão de 10% sobre as vendas sincronizadas.</p>
        </div>
        <span className={`ao-status ao-status--${statusPill(invoice.status)}`}>
          {invoice.status}
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "18px",
          alignItems: "end",
        }}
      >
        <div>
          <span className="ao-stat-card-eyebrow">Vendas sincronizadas</span>
          <div className="ao-stat-card-value" style={{ marginTop: "6px" }}>
            {formatMoney(invoice.sales_total, invoice.currency)}
          </div>
        </div>
        <div>
          <span className="ao-stat-card-eyebrow">Comissão (10%)</span>
          <div
            className="ao-stat-card-value"
            style={{ marginTop: "6px", color: "var(--accent-3)" }}
          >
            {formatMoney(invoice.commission_amount, invoice.currency)}
          </div>
        </div>
        <div>
          <span className="ao-stat-card-eyebrow">Vencimento</span>
          <div style={{ marginTop: "6px", fontFamily: "var(--font-mono)" }}>
            {invoice.due_date ?? "—"}
          </div>
        </div>
      </div>

      <div style={{ marginTop: "18px" }}>
        {invoice.pay_url ? (
          <a
            href={invoice.pay_url}
            target="_blank"
            rel="noreferrer"
            className="ao-btn-ghost"
          >
            Pagar comissão
          </a>
        ) : (
          <button type="button" className="ao-btn-ghost" disabled>
            Pagar comissão (indisponível)
          </button>
        )}
      </div>
    </div>
  );
}
