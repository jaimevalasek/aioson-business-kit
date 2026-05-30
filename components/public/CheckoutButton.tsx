"use client";

import { useState } from "react";

export function CheckoutButton({ slug, label }: { slug: string; label: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const json = await res.json();
      if (json.url) {
        window.location.href = json.url;
        return;
      }
      setError(json.error ?? "Não foi possível iniciar o checkout.");
    } catch {
      setError("Erro de rede ao iniciar o checkout.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={go}
        className="ao-btn-ghost"
        disabled={loading}
        style={{ justifyContent: "center", width: "100%" }}
      >
        {loading ? "Redirecionando…" : label}
      </button>
      {error ? (
        <span className="ao-help" style={{ color: "var(--accent-3)" }}>
          {error}
        </span>
      ) : null}
    </>
  );
}
