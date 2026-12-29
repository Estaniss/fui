import type { Metadata, Viewport } from 'next';
import { ThemeProvider } from '@/providers/theme-provider';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Fui! — sua coleção de experiências', template: '%s · Fui!' },
  description: 'Guarde seus shows, festivais e experiências culturais em uma coleção que é sua.',
  applicationName: 'Fui!',
  icons: { icon: '/brand/fui-symbol.png', apple: '/brand/fui-symbol.png' },
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Fui!' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0E0A14' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR" data-theme="dark"><body><ThemeProvider>{children}</ThemeProvider></body></html>;
}
