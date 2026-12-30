import type { Metadata, Viewport } from 'next';
import { AntdProvider } from '@/components/providers/AntdProvider';
import { PublicShell } from '@/components/layout/PublicShell';
import { SITE_NAME, SITE_TAGLINE } from '@/lib/constants';
import './globals.css';
import './pc-public-v2.css';

export const metadata: Metadata = {
  title: {
    default: SITE_NAME,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_TAGLINE,
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning>
        <AntdProvider>
          <PublicShell>{children}</PublicShell>
        </AntdProvider>
      </body>
    </html>
  );
}
