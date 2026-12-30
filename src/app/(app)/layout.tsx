import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import '@/components/settings/settings.css';

export default function ProductLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
