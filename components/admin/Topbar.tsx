import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { logoutAction } from "@/lib/auth/actions";

// Topbar do painel (placeholder do Command Dock completo do skill). Single-operator.
export function Topbar() {
  return (
    <header className="app-topbar">
      <Link href="/dashboard" className="app-topbar-brand">
        <span className="mono">aioson</span>
        Business Kit
      </Link>
      <div className="app-topbar-spacer" />
      <ThemeToggle />
      <span className="app-operator">Operador</span>
      <form action={logoutAction}>
        <button type="submit" className="ao-btn-ghost">
          Sair
        </button>
      </form>
    </header>
  );
}
