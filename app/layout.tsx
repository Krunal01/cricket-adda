import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Archivo } from 'next/font/google';
import ThemeToggle from '@/components/ThemeToggle';

const archivo = Archivo({ subsets: ['latin'], weight: ['400', '600', '700', '800', '900'], style: ['normal', 'italic'], variable: '--font' });
const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: 'Cricket Adda – Book your slot',
  description: 'Book cricket or football slots at Cricket Adda, Juna Kosamba. Open every day, 6 PM to 1 AM.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/favicon.ico', apple: '/brand/icon-192.png' },
  appleWebApp: { capable: true, title: 'Cricket Adda', statusBarStyle: 'black-translucent' },
  openGraph: { title: 'Cricket Adda – Book your slot', description: 'Cricket and football slots, open 6 PM to 1 AM.', images: ['/brand/og.jpg'] },
};
export const viewport: Viewport = { themeColor: '#04100A', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function Root({ children }: { children: React.ReactNode }) {
  return (<html lang="en" className={archivo.variable}><body><ThemeToggle />{children}</body></html>);
}
