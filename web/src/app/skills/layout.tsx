import type { Metadata } from 'next';
import { SITE_TAGLINE } from '@/lib/constants';
import { pageTitle } from '@/lib/page-title';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: pageTitle('设计技能库'),
  description: SITE_TAGLINE,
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
