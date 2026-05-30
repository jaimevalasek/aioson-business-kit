import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { Sidebar } from "@/components/admin/Sidebar";
import { Topbar } from "@/components/admin/Topbar";

// Shell do painel + guarda autoritativa de sessão (default-deny, SEC-SBD-07).
// O middleware faz o redirect rápido; aqui validamos o seal da sessão.
export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();
  if (!session.operator) redirect("/login");

  return (
    <div className="ao-shell">
      <Topbar />
      <Sidebar />
      <main className="ao-shell-content">
        <div className="ao-content">{children}</div>
      </main>
    </div>
  );
}
