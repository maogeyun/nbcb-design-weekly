import type { Metadata } from 'next';
import { SITE_TAGLINE } from '@/lib/constants';
import { getPublishedIssues } from '@/lib/store';
import { getSkills } from '@/lib/skills-store';
import { pageTitle } from '@/lib/page-title';
import { buildPageMetadata } from '@/lib/seo';
import { AboutPageClient } from './AboutPageClient';

export const metadata: Metadata = buildPageMetadata({
  title: pageTitle('关于周刊'),
  description: SITE_TAGLINE,
  path: '/about',
  ogType: 'website',
});

export default function AboutPage() {
  const issues = getPublishedIssues().filter((issue) => issue.status === 'published');

  return (
    <AboutPageClient
      issueCount={issues.length}
      articleTotal={issues.reduce((sum, issue) => sum + issue.article_count, 0)}
      skillCount={getSkills().length}
    />
  );
}
