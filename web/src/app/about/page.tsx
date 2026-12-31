import type { Metadata } from 'next';
import { getPublishedIssues } from '@/lib/store';
import { getSkills } from '@/lib/skills-store';
import { pageTitle } from '@/lib/page-title';
import { buildPageMetadata, SEO_SITE_TAGLINE } from '@/lib/seo';
import { AboutPageClient } from './AboutPageClient';

export const metadata: Metadata = buildPageMetadata({
  title: pageTitle('About'),
  description: SEO_SITE_TAGLINE,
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
