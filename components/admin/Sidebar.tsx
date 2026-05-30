"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  IconActivity,
  IconBox,
  IconDashboard,
  IconKey,
  IconPlug,
  IconReceipt,
  IconRepeat,
  IconSettings,
  IconUsers,
} from "@/components/icons";

type NavItem = { href: string; label: string; icon: ReactNode };
type NavSection = { eyebrow: string; items: NavItem[] };

const SECTIONS: NavSection[] = [
  {
    eyebrow: "Visão geral",
    items: [{ href: "/dashboard", label: "Dashboard", icon: <IconDashboard className="ic" /> }],
  },
  {
    eyebrow: "Catálogo",
    items: [
      { href: "/products", label: "Produtos", icon: <IconBox className="ic" /> },
      { href: "/sync", label: "Apps sincronizados", icon: <IconPlug className="ic" /> },
    ],
  },
  {
    eyebrow: "Vendas",
    items: [
      { href: "/customers", label: "Clientes", icon: <IconUsers className="ic" /> },
      { href: "/subscriptions", label: "Assinaturas", icon: <IconRepeat className="ic" /> },
      { href: "/licenses", label: "Licenças", icon: <IconKey className="ic" /> },
    ],
  },
  {
    eyebrow: "Aioson",
    items: [
      { href: "/commissions", label: "Comissões", icon: <IconReceipt className="ic" /> },
      { href: "/events", label: "Eventos de sync", icon: <IconActivity className="ic" /> },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  return (
    <aside className="ao-shell-sidebar ao-sidebar">
      {SECTIONS.map((section) => (
        <div className="ao-sidebar-section" key={section.eyebrow}>
          <p className="ao-sidebar-eyebrow">{section.eyebrow}</p>
          {section.items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="ao-sidebar-link"
              aria-current={isActive(item.href) ? "page" : undefined}
            >
              {item.icon}
              <span className="label">{item.label}</span>
            </Link>
          ))}
        </div>
      ))}

      <div className="ao-sidebar-section">
        <Link
          href="/settings"
          className="ao-sidebar-link"
          aria-current={isActive("/settings") ? "page" : undefined}
        >
          <IconSettings className="ic" />
          <span className="label">Configurações</span>
        </Link>
      </div>

      <div className="ao-sidebar-foot">
        <span className="eyebrow">Status</span>
        <p>Conexão Aioson e Stripe aparecem aqui após Configurações.</p>
      </div>
    </aside>
  );
}
