import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SITE_TAGLINE } from '@/lib/constants';
import { pageTitle } from '@/lib/page-title';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: pageTitle('本期周刊'),
  description: SITE_TAGLINE,
  path: '/weekly/current',
  ogType: 'website',
});

export default function WeeklyCurrentPage() {
  redirect('/');
}
