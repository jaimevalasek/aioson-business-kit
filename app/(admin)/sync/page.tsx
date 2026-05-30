import Link from "next/link";
import { listApps } from "@/lib/services/aioson-client";

export const dynamic = "force-dynamic";

// Apps publicados no aioson.com (read-through, §17-gated). Sem conexão → CTA p/ Settings.
export default async function SyncPage() {
  const result = await listApps();

  return (
    <>
      <div className="ao-page-header">
        <div className="ao-page-header-row">
          <div className="ao-page-header-copy">
            <p className="ao-page-header-eyebrow">Catálogo</p>
            <h1 className="ao-page-header-title">Apps sincronizados</h1>
            <p className="ao-page-header-desc">
              Apps publicados no aioson.com disponíveis para vender no seu domínio.
            </p>
          </div>
        </div>
      </div>

      {!result.ok ? (
        <div className="ao-empty">
          <div className="ao-empty-title">Sem conexão com o aioson.com</div>
          <p className="ao-empty-desc">
            {result.error} Configure a API key da Aioson para listar seus apps.
          </p>
          <Link href="/settings" className="ao-btn-ghost">Ir para Configurações</Link>
        </div>
      ) : result.data.length === 0 ? (
        <div className="ao-empty">
          <div className="ao-empty-title">Nenhum app publicado</div>
          <p className="ao-empty-desc">Publique um app no aioson.com para vê-lo aqui.</p>
        </div>
      ) : (
        <div className="ao-table-wrap">
          <table className="ao-table">
            <thead>
              <tr>
                <th>App</th>
                <th>ID</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {result.data.map((app) => (
                <tr key={app.id}>
                  <td>{app.name}</td>
                  <td className="mono">{app.id}</td>
                  <td>{app.status}</td>
                  <td>
                    <Link href={`/products/new?app=${app.id}`} className="ao-btn-ghost">
                      Vincular a produto
                    </Link>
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
