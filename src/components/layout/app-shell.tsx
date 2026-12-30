'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FuiLogo } from '@/components/brand/fui-logo';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import styles from './mobile-more-menu.module.css';

const navigation = [
  { href: '/dashboard', label: 'Início', icon: '⌂' },
  { href: '/shows', label: 'Meus shows', icon: '▣' },
  { href: '/artists', label: 'Artistas', icon: '◉' },
  { href: '/stats', label: 'Estatísticas', icon: '▥' },
  { href: '/events', label: 'Eventos', icon: '✳' },
  { href: '/goals', label: 'Metas', icon: '◎' },
  { href: '/agenda', label: 'Agenda', icon: '▦' },
  { href: '/settings', label: 'Configurações', icon: '⚙' },
];

const mobilePrimary = [navigation[0], navigation[1], navigation[4], navigation[6]];
const mobileMore = [navigation[2], navigation[3], navigation[5], navigation[7]];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = mobileMore.some((item) => isActive(pathname, item.href));

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMoreOpen(false);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [moreOpen]);

  return (
    <div className="app-shell">
      <aside className="side-rail" aria-label="Navegação principal">
        <Link href="/dashboard" className="brand-link" aria-label="Fui! início"><FuiLogo /></Link>
        <nav className="side-nav">
          {navigation.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link key={item.href} href={item.href} className={`nav-link ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined}>
                <span className="nav-icon" aria-hidden="true">{item.icon}</span><span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="side-footer"><ThemeToggle /><span className="local-status"><i /> Seus dados neste dispositivo</span></div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="mobile-brand"><FuiLogo compact /></div>
          <div className="topbar-context"><span className="eyebrow">SUA HISTÓRIA EM EXPERIÊNCIAS</span><span className="topbar-title">Colecione o que faz você vibrar.</span></div>
          <div className="topbar-actions"><ThemeToggle /><Link href="/settings" className="avatar-button" aria-label="Configurações">T</Link></div>
        </header>
        <main className="page-content">{children}</main>
      </div>

      <nav className={`bottom-nav ${styles.bottomNav}`} aria-label="Navegação mobile">
        {mobilePrimary.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link key={item.href} href={item.href} className={`bottom-nav-link ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined}>
              <span aria-hidden="true">{item.icon}</span><small>{item.label === 'Meus shows' ? 'Shows' : item.label}</small>
            </Link>
          );
        })}
        <button type="button" className={`bottom-nav-link ${styles.moreTrigger} ${moreActive || moreOpen ? 'active' : ''}`} aria-expanded={moreOpen} aria-controls="fui-mobile-more-menu" onClick={() => setMoreOpen((open) => !open)}>
          <span aria-hidden="true">{moreOpen ? '×' : '•••'}</span><small>Mais</small>
        </button>
        {moreOpen && (
          <>
            <button type="button" className={styles.dismissLayer} aria-label="Fechar menu" onClick={() => setMoreOpen(false)} />
            <div id="fui-mobile-more-menu" className={styles.moreMenu}>
              <span className={styles.menuEyebrow}>EXPLORE O FUI!</span>
              {mobileMore.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link key={item.href} href={item.href} className={`${styles.moreLink} ${active ? styles.moreLinkActive : ''}`} aria-current={active ? 'page' : undefined}>
                    <span aria-hidden="true">{item.icon}</span>{item.label}<span className={styles.moreArrow} aria-hidden="true">↗</span>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </nav>
    </div>
  );
}
