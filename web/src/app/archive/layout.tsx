import type { Metadata } from 'next';
import { SITE_TAGLINE } from '@/lib/constants';
import { pageTitle } from '@/lib/page-title';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: pageTitle('往期归档'),
  description: SITE_TAGLINE,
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
