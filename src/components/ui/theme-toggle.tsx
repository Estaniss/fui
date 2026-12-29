'use client';

import { useTheme } from '@/providers/theme-provider';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <button type="button" onClick={toggleTheme} className="theme-toggle" aria-label={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'} title={isDark ? 'Tema claro' : 'Tema escuro'}>
      <span aria-hidden="true">{isDark ? '☼' : '◐'}</span>
      <span className="theme-toggle-label">{isDark ? 'Tema claro' : 'Tema escuro'}</span>
    </button>
  );
}
