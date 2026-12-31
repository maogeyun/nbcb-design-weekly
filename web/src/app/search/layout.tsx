import type { Metadata } from 'next';
import { SITE_TAGLINE } from '@/lib/constants';
import { pageTitle } from '@/lib/page-title';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: pageTitle('全站检索'),
  description: SITE_TAGLINE,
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
