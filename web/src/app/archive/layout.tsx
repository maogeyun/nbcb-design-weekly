import type { Metadata } from 'next';
import { pageTitle } from '@/lib/page-title';
import { buildPageMetadata, SEO_SITE_TAGLINE } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: pageTitle('Archive'),
  description: SEO_SITE_TAGLINE,
  path: '/archive',
  ogType: 'website',
});

export default function ArchiveLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
