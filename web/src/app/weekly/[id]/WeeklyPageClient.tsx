'use client';

import { useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import type { ArticleCategory, IssueDetail } from '@/types';
import { CATEGORY_LABELS, CATEGORY_ORDER } from '@/lib/constants';
import { buildAppHref } from '@/lib/app-link';
import { filterArticlesByCategory, parseArticleCategory } from '@/lib/article-utils';
import { formatIssueLabel, padIssueNumber } from '@/lib/v2-content';
import { V2CategoryChip } from '@/components/v2/V2CategoryChip';

function buildWeeklyHref(
  issueId: string,
  from: string | null,
  category?: ArticleCategory,
): string {
  const base = buildAppHref(`/weekly/${issueId}`, {
    from: from === 'archive' ? 'archive' : from === 'home' ? 'home' : undefined,
  });
  if (!category) return base;
  const separator = base.includes('?') ? '&' : '?';
  return `${base}${separator}category=${category}`;
}

export function WeeklyPageClient({ issue }: { issue: IssueDetail }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawCategory = searchParams.get('category');
  const from = searchParams.get('from');
  const category = parseArticleCategory(rawCategory);

  useEffect(() => {
    if (rawCategory && !category) {
      router.replace(buildWeeklyHref(issue.id, from));
    }
  }, [rawCategory, category, issue.id, from, router]);

  const filtered = useMemo(
    () => filterArticlesByCategory(issue.articles, category),
    [issue.articles, category],
  );

  const weeklyFrom = from === 'archive' ? 'archive' : 'home';

  return (
    <div className="v2-page">
      <section className="v2-issue-feature v2-glass-3">
        <div className="v2-issue-badge v2-issue-badge--solid">
          {padIssueNumber(issue.issue_number)}
          <small>本期</small>
        </div>
        <div>
          <h1 className="v2-page-title" style={{ fontSize: 28 }}>
            {formatIssueLabel(issue)}
          </h1>
          <p className="v2-page-desc">
            {issue.publish_date} · 共 {issue.article_count} 篇 · {CATEGORY_LABELS.ui_design}{' '}
            {issue.category_counts.ui_design} · {CATEGORY_LABELS.design_experience}{' '}
            {issue.category_counts.design_experience} · {CATEGORY_LABELS.ai_frontier}{' '}
            {issue.category_counts.ai_frontier}
          </p>
          {issue.cover_summary?.trim() ? (
            <p style={{ marginTop: 10 }}>{issue.cover_summary.trim()}</p>
          ) : null}
        </div>
        <Link href="/archive" className="v2-btn v2-btn--ghost v2-btn--small">
          返回归档
        </Link>
      </section>

      <div className="v2-filter-row">
        <button
          type="button"
          className={`v2-filter-pill${!category ? ' is-active' : ''}`}
          onClick={() => router.replace(buildWeeklyHref(issue.id, from))}
        >
          全部 {issue.article_count}
        </button>
        {CATEGORY_ORDER.map((key) => (
          <button
            type="button"
            key={key}
            className={`v2-filter-pill${category === key ? ' is-active' : ''}`}
            onClick={() => router.replace(buildWeeklyHref(issue.id, from, key))}
          >
            {CATEGORY_LABELS[key]} {issue.category_counts[key]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="v2-empty">
          本期暂无{category ? CATEGORY_LABELS[category] : ''}文章
        </div>
      ) : (
        <div className="v2-article-grid">
          {filtered.map((article) => (
            <Link
              key={article.id}
              href={buildAppHref(`/article/${article.id}`, {
                from: 'weekly',
                issueId: issue.id,
                issueNumber: issue.issue_number,
                weeklyFrom,
              })}
              className="v2-article-card v2-glass-2"
            >
              <div className="v2-article-card__meta">
                <V2CategoryChip category={article.category} />
                <span>{article.published_at}</span>
              </div>
              <h3>{article.title}</h3>
              <p>{article.introduction}</p>
              <div className="v2-article-card__foot">
                <span>{article.source_name}</span>
                <span className="v2-link-more">查看详情 →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
