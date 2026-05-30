import { SettingsForm } from "@/components/admin/SettingsForm";
import { getSettingStatus } from "@/lib/services/settings";

// Lê do banco em runtime — dinâmica (não prerender em build).
export const dynamic = "force-dynamic";

const KEYS = [
  "AIOSON_API_URL",
  "AIOSON_API_KEY",
  "AIOSON_WEBHOOK_SECRET",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
];

export default async function SettingsPage() {
  const entries = await Promise.all(
    KEYS.map(async (k) => [k, await getSettingStatus(k)] as const),
  );
  const statuses = Object.fromEntries(entries);

  return (
    <>
      <div className="ao-page-header">
        <div className="ao-page-header-row">
          <div className="ao-page-header-copy">
            <p className="ao-page-header-eyebrow">Configurações</p>
            <h1 className="ao-page-header-title">Conexões</h1>
            <p className="ao-page-header-desc">
              Chaves da Aioson e do Stripe. Segredos ficam cifrados no banco (AES-256-GCM)
              e nunca voltam ao navegador.
            </p>
          </div>
        </div>
      </div>
      <SettingsForm statuses={statuses} />
    </>
  );
}
