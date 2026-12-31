import type { Metadata } from 'next';
import { pageTitle } from '@/lib/page-title';
import { buildPageMetadata, SEO_SITE_TAGLINE } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: pageTitle('Design Skills'),
  description: SEO_SITE_TAGLINE,
  path: '/skills',
  ogType: 'website',
});

export default function SkillsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
