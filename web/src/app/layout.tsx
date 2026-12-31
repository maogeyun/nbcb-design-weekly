import { listAvailableOverlays } from '@/lib/i18n/overlay-manifest';
import type { Metadata, Viewport } from 'next';
import { AntdProvider } from '@/components/providers/AntdProvider';
import { PublicShell } from '@/components/layout/PublicShell';
import { listZhDocumentTitles } from '@/lib/i18n/zh-document-titles';
import { buildPageMetadata, SEO_SITE_NAME, SEO_SITE_TAGLINE, SITE_ORIGIN } from '@/lib/seo';
import { getPublishedIssues } from '@/lib/store';
import { getSkills } from '@/lib/skills-store';
import { parseSpineBadgeVariant } from '@/lib/spine-badge';
import { isSpecialIssue, issueYear, type ShellStats } from '@/lib/v3-editorial';
import './globals.css';
import './pc-public-v3.css';
import './banner.css';
import './i18n.css';
import './share-poster.css';

function getShellStats(): ShellStats {
  const published = getPublishedIssues().filter((issue) => issue.status === 'published');
  const issues = published.map((issue) => {
    const badgeVariant = parseSpineBadgeVariant(issue.badgeVariant);
    return {
      id: issue.id,
      number: issue.issue_number,
      year: issueYear(issue),
      special: isSpecialIssue(issue),
      ...(badgeVariant ? { badgeVariant } : {}),
    };
  });
  return {
    latest: issues[0] ?? null,
    issues,
    issueCount: published.length,
    articleCount: published.reduce((sum, issue) => sum + issue.article_count, 0),
    skillCount: getSkills().length,
  };
}

const homeShare = buildPageMetadata({
  title: SEO_SITE_NAME,
  description: SEO_SITE_TAGLINE,
  path: '/',
  ogType: 'website',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: SEO_SITE_NAME,
    template: `%s · ${SEO_SITE_NAME}`,
  },
  description: SEO_SITE_TAGLINE,
  applicationName: SEO_SITE_NAME,
  openGraph: homeShare.openGraph,
  twitter: homeShare.twitter,
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml', sizes: 'any' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/icon-512.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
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
    <html lang="en">
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
      </head>
      <body suppressHydrationWarning>
        <AntdProvider>
          <PublicShell stats={getShellStats()} overlays={listAvailableOverlays()} zhTitles={listZhDocumentTitles()}>{children}</PublicShell>
        </AntdProvider>
      </body>
    </html>
  );
}
