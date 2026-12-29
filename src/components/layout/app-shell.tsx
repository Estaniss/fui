"use client";

import type { ReactNode } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FuiLogo } from "@/components/brand/fui-logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const navigation = [
  { href: "/shows", label: "Meus shows", icon: "▣" },
  { href: "/artists", label: "Artistas", icon: "◉" },
  { href: "/stats", label: "Estatísticas", icon: "▥" },
  { href: "/events", label: "Eventos", icon: "✳" },
  { href: "/goals", label: "Metas", icon: "◎" },
  { href: "/agenda", label: "Agenda", icon: "▦" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="app-shell">
      <aside className="side-rail" aria-label="Navegação principal">
        <Link href="/shows" className="brand-link" aria-label="Fui! início">
          <FuiLogo />
        </Link>
        <nav className="side-nav">
          {navigation.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link ${active ? "active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <span className="nav-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="side-footer">
          <ThemeToggle />
          <span className="local-status">
            <i /> Seus dados neste dispositivo
          </span>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="mobile-brand">
            <FuiLogo compact />
          </div>
          <div className="topbar-context">
            <span className="eyebrow">SUA HISTÓRIA EM EXPERIÊNCIAS</span>
            <span className="topbar-title">
              Colecione o que faz você vibrar.
            </span>
          </div>
          <div className="topbar-actions">
            <ThemeToggle />
            <button type="button" className="avatar-button" aria-label="Perfil">
              T
            </button>
          </div>
        </header>
        <main className="page-content">{children}</main>
      </div>
      <nav className="bottom-nav" aria-label="Navegação mobile">
        {navigation.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`bottom-nav-link ${active ? "active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <span aria-hidden="true">{item.icon}</span>
              <small>{item.label}</small>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
