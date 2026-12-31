import type { Metadata } from 'next';
import { getPublishedIssues } from '@/lib/store';
import { getSkills } from '@/lib/skills-store';
import { pageTitle } from '@/lib/page-title';
import { AboutPageClient } from './AboutPageClient';

export const metadata: Metadata = {
  title: { absolute: pageTitle('关于周刊') },
};

export default function AboutPage() {
  const issues = getPublishedIssues().filter((issue) => issue.status === 'published');
  const latest = issues[0];

  return (
    <AboutPageClient
      latest={latest ? { id: latest.id, title: latest.title, issue_number: latest.issue_number } : null}
      issueCount={issues.length}
      articleTotal={issues.reduce((sum, issue) => sum + issue.article_count, 0)}
      skillCount={getSkills().length}
    />
  );
}
