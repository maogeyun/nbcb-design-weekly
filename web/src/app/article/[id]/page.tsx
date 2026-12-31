import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { getStaticArticleParams } from '@/lib/static-params';
import { getIssueById, getPublishedArticleById } from '@/lib/store';
import { pageTitle } from '@/lib/page-title';
import { buildPageMetadata, shareDescription } from '@/lib/seo';
import { englishArticleDescription, englishArticleTitle } from '@/lib/seo-en-copy';
import { specialBadgeLabel } from '@/lib/v3-editorial';
import { BreadcrumbPageData } from '@/components/layout/BreadcrumbProvider';
import { ArticlePageClient } from './ArticlePageClient';

export function generateStaticParams() {
  return getStaticArticleParams();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const article = getPublishedArticleById(id);
  return buildPageMetadata({
    title: pageTitle(englishArticleTitle(article)),
    description: shareDescription(englishArticleDescription(article)),
    path: `/article/${id}`,
    ogType: 'article',
  });
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const article = getPublishedArticleById(id);
  if (!article || !article.issue_id) {
    notFound();
  }

  const issue = getIssueById(article.issue_id);
  if (!issue || issue.status !== 'published') {
    notFound();
  }

  const specialLabel = specialBadgeLabel(issue) ?? undefined;

  return (
    <Suspense>
      <BreadcrumbPageData
        data={{
          issueNumber: issue.issue_number,
          issueId: article.issue_id,
          issueLabel: specialLabel,
          title: article.title,
        }}
      />
      <ArticlePageClient
        article={article}
        issueId={article.issue_id}
        issueNumber={issue.issue_number}
        issueTitle={issue.title}
        specialLabel={specialLabel}
        issueArticles={issue.articles}
        posterIssue={issue}
      />
    </Suspense>
  );
}
