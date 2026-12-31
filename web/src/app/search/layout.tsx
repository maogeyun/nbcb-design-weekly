import type { Metadata } from 'next';
import { pageTitle } from '@/lib/page-title';
import { buildPageMetadata, SEO_SITE_TAGLINE } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: pageTitle('Search'),
  description: SEO_SITE_TAGLINE,
  path: '/search',
  ogType: 'website',
});

export default function SearchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
