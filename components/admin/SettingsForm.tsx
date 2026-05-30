"use client";

import { useActionState, useState } from "react";
import { saveSettingsAction } from "@/lib/services/settings-actions";

type FieldStatus = { configured: boolean; masked: string };
type Props = { statuses: Record<string, FieldStatus> };

const FIELDS: { key: string; label: string; secret?: boolean; placeholder?: string }[] = [
  { key: "AIOSON_API_URL", label: "Aioson API URL", placeholder: "https://aioson.com" },
  { key: "AIOSON_API_KEY", label: "Aioson API Key", secret: true },
  { key: "AIOSON_WEBHOOK_SECRET", label: "Aioson Webhook Secret", secret: true },
  { key: "STRIPE_SECRET_KEY", label: "Stripe Secret Key", secret: true },
  { key: "STRIPE_WEBHOOK_SECRET", label: "Stripe Webhook Secret", secret: true },
  { key: "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY", label: "Stripe Publishable Key" },
];

export function SettingsForm({ statuses }: Props) {
  const [msg, formAction, pending] = useActionState(saveSettingsAction, undefined);
  const [testState, setTestState] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  async function testConnection() {
    setTesting(true);
    setTestState(null);
    try {
      const res = await fetch("/api/aioson/test-connection", { method: "POST" });
      const json = await res.json();
      setTestState(
        json.ok ? `Conexão OK — ${json.apps} app(s) visível(is).` : `Falhou: ${json.error}`,
      );
    } catch {
      setTestState("Erro de rede ao testar.");
    } finally {
      setTesting(false);
    }
  }

  return (
    <form action={formAction} className="ao-card" style={{ display: "grid", gap: "14px", maxWidth: "560px" }}>
      {FIELDS.map((f) => {
        const st = statuses[f.key];
        return (
          <div className="ao-field" key={f.key}>
            <label className="ao-field-label" htmlFor={f.key}>
              {f.label}
            </label>
            <input
              id={f.key}
              name={f.key}
              type={f.secret ? "password" : "text"}
              className="ao-input"
              autoComplete="off"
              placeholder={
                f.secret && st?.configured
                  ? "•••••••• (configurado — deixe em branco para manter)"
                  : f.placeholder ?? ""
              }
              defaultValue={!f.secret && st?.configured ? st.masked : ""}
            />
          </div>
        );
      })}

      {msg ? (
        <span className="ao-help" style={{ color: "var(--accent-4)" }}>
          {msg}
        </span>
      ) : null}

      <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
        <button type="submit" className="ao-btn-ghost" disabled={pending}>
          {pending ? "Salvando…" : "Salvar"}
        </button>
        <button type="button" className="ao-btn-ghost" onClick={testConnection} disabled={testing}>
          {testing ? "Testando…" : "Testar conexão"}
        </button>
        {testState ? <span className="ao-help">{testState}</span> : null}
      </div>
    </form>
  );
}
