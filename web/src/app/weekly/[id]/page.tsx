import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { getStaticIssueParams } from '@/lib/static-params';
import { getIssueById, getPublishedIssues } from '@/lib/store';
import { formatIssueYearLabel, issueYear, isSpecialIssue } from '@/lib/v3-editorial';
import { pageTitle } from '@/lib/page-title';
import { buildPageMetadata, shareDescription } from '@/lib/seo';
import { englishIssueDescription, englishIssueTitle } from '@/lib/seo-en-copy';
import { BreadcrumbPageData } from '@/components/layout/BreadcrumbProvider';
import { WeeklyPageClient } from './WeeklyPageClient';

export function generateStaticParams() {
  return getStaticIssueParams();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const issue = getIssueById(id);
  const published = issue && issue.status === 'published' ? issue : null;
  return buildPageMetadata({
    title: pageTitle(englishIssueTitle(published)),
    description: shareDescription(englishIssueDescription(published)),
    path: `/weekly/${id}`,
    ogType: 'website',
  });
}

export default async function WeeklyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const issue = getIssueById(id);
  if (!issue || issue.status !== 'published') {
    notFound();
  }

  const published = getPublishedIssues()
    .filter((item) => item.status === 'published')
    .sort((a, b) => a.issue_number - b.issue_number);
  const index = published.findIndex((item) => item.id === issue.id);
  const prevIssue = index > 0 ? published[index - 1] : null;
  const nextIssue =
    index >= 0 && index < published.length - 1 ? published[index + 1] : null;

  return (
    <Suspense>
      <BreadcrumbPageData
        data={{
          issueNumber: issue.issue_number,
          issueId: issue.id,
          issueYear: issueYear(issue),
          issueLabel: isSpecialIssue(issue) ? formatIssueYearLabel(issue) : undefined,
        }}
      />
      <WeeklyPageClient
        issue={issue}
        prevIssue={prevIssue}
        nextIssue={nextIssue}
        publishedCount={published.length}
      />
    </Suspense>
  );
}
