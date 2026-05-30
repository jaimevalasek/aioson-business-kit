"use client";

import { useActionState } from "react";
import { loginAction } from "@/lib/auth/actions";

// Login single-operator (sem tabela de usuários). Senha = OPERATOR_PASSWORD_HASH.
export default function LoginPage() {
  const [error, formAction, pending] = useActionState(loginAction, undefined);

  return (
    <main
      style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "24px" }}
    >
      <div className="ao-card" style={{ width: "100%", maxWidth: "380px" }}>
        <div className="ao-card-head">
          <div>
            <h1 className="ao-card-title">Aioson Business Kit</h1>
            <p className="ao-card-sub">Acesso do operador</p>
          </div>
        </div>

        <form action={formAction} style={{ display: "grid", gap: "14px" }}>
          <div className="ao-field">
            <label className="ao-field-label" htmlFor="password">
              Senha
            </label>
            <input
              id="password"
              name="password"
              type="password"
              className="ao-input"
              autoComplete="current-password"
              placeholder="••••••••"
              required
            />
          </div>

          {error ? (
            <span className="ao-help" style={{ color: "var(--accent-3)" }}>
              {error}
            </span>
          ) : null}

          <button
            type="submit"
            className="ao-btn-ghost"
            style={{ justifyContent: "center" }}
            disabled={pending}
          >
            {pending ? "Entrando…" : "Entrar"}
          </button>
        </form>
      </div>
    </main>
  );
}
