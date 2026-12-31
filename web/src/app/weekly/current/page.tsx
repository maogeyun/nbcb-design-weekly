import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { pageTitle } from '@/lib/page-title';
import { buildPageMetadata, SEO_SITE_TAGLINE } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: pageTitle('Current issue'),
  description: SEO_SITE_TAGLINE,
  path: '/weekly/current',
  ogType: 'website',
});

export default function WeeklyCurrentPage() {
  redirect('/');
}
