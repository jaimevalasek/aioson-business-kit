import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { statusPill } from "@/lib/labels";
import { retryOutboundEvent } from "@/lib/services/outbox-actions";

export const dynamic = "force-dynamic";

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const active = tab === "inbound" ? "inbound" : "outbound";

  return (
    <>
      <div className="ao-page-header">
        <div className="ao-page-header-row">
          <div className="ao-page-header-copy">
            <p className="ao-page-header-eyebrow">Aioson</p>
            <h1 className="ao-page-header-title">Eventos de sync</h1>
            <p className="ao-page-header-desc">
              Eventos enviados ao aioson.com (outbound) e webhooks recebidos (inbound).
            </p>
          </div>
        </div>
      </div>

      <div className="ao-tabs" style={{ marginBottom: "18px" }}>
        <Link href="/events?tab=outbound" className="ao-tab" aria-selected={active === "outbound"}>
          Outbound · Aioson
        </Link>
        <Link href="/events?tab=inbound" className="ao-tab" aria-selected={active === "inbound"}>
          Inbound · Webhooks
        </Link>
      </div>

      {active === "outbound" ? <OutboundTable /> : <InboundTable />}
    </>
  );
}

async function OutboundTable() {
  const rows = await prisma.aiosonOutboundEvent.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  if (rows.length === 0) {
    return (
      <div className="ao-empty">
        <div className="ao-empty-title">Nenhum evento enviado</div>
        <p className="ao-empty-desc">Eventos para o aioson.com aparecem aqui conforme as vendas acontecem.</p>
      </div>
    );
  }

  return (
    <div className="ao-table-wrap">
      <table className="ao-table">
        <thead>
          <tr>
            <th>Evento</th>
            <th>Status</th>
            <th className="num">Tentativas</th>
            <th>Próx. tentativa</th>
            <th>Erro</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((ev) => (
            <tr key={ev.id}>
              <td className="mono">{ev.eventType}</td>
              <td>
                <span className={`ao-status ao-status--${statusPill(ev.syncStatus)}`}>
                  {ev.syncStatus}
                </span>
              </td>
              <td className="num">
                {ev.attempts}/{ev.maxAttempts}
              </td>
              <td className="mono">{formatDate(ev.nextAttemptAt)}</td>
              <td style={{ color: "var(--muted)", maxWidth: "220px" }}>
                {ev.lastError ? ev.lastError.slice(0, 80) : "—"}
              </td>
              <td>
                {ev.syncStatus === "failed" ? (
                  <form action={retryOutboundEvent.bind(null, ev.id)}>
                    <button type="submit" className="ao-btn-ghost">Retry</button>
                  </form>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function InboundTable() {
  const rows = await prisma.webhookEvent.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  if (rows.length === 0) {
    return (
      <div className="ao-empty">
        <div className="ao-empty-title">Nenhum webhook recebido</div>
        <p className="ao-empty-desc">Webhooks do Stripe processados aparecem aqui (idempotentes).</p>
      </div>
    );
  }

  return (
    <div className="ao-table-wrap">
      <table className="ao-table">
        <thead>
          <tr>
            <th>Provedor</th>
            <th>Evento</th>
            <th>Status</th>
            <th>Processado</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((ev) => (
            <tr key={ev.id}>
              <td className="mono">{ev.provider}</td>
              <td className="mono">{ev.eventType}</td>
              <td>
                <span className={`ao-status ao-status--${statusPill(ev.status)}`}>{ev.status}</span>
              </td>
              <td className="mono">{formatDate(ev.processedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
