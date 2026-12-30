'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import type { ArticleCategory, IssueDetail, IssueSummary } from '@/types';
import { CATEGORY_LABELS, CATEGORY_ORDER } from '@/lib/constants';
import { buildAppHref } from '@/lib/app-link';
import { filterArticlesByCategory, parseArticleCategory } from '@/lib/article-utils';
import { formatIssueLabel, splitCoverSummaryParagraphs } from '@/lib/v2-content';
import {
  getServerSearchSnapshot,
  getWindowSearchSnapshot,
  replaceWindowSearch,
  subscribeWindowSearch,
} from '@/lib/url-state';
import { IssueCover } from '@/components/home/IssueCover';
import { FeaturedArticleCard } from '@/components/home/FeaturedArticleCard';
import { SectionHead } from '@/components/v3/PrintMarks';

export function WeeklyPageClient({
  issue,
  prevIssue,
  nextIssue,
  publishedCount,
  articleTotal,
}: {
  issue: IssueDetail;
  prevIssue: IssueSummary | null;
  nextIssue: IssueSummary | null;
  publishedCount: number;
  articleTotal: number;
}) {
  const search = useSyncExternalStore(
    subscribeWindowSearch,
    getWindowSearchSnapshot,
    getServerSearchSnapshot,
  );
  const urlParams = useMemo(
    () => new URLSearchParams(search.startsWith('?') ? search.slice(1) : search),
    [search],
  );
  const rawCategory = urlParams.get('category');
  const category = parseArticleCategory(rawCategory);
  const from = urlParams.get('from');
  const [copied, setCopied] = useState(false);
  const summaryParagraphs = splitCoverSummaryParagraphs(issue.cover_summary ?? '');

  const syncUrl = (nextCategory?: ArticleCategory | null, nextFrom = from) => {
    const params = new URLSearchParams();
    if (nextFrom === 'archive' || nextFrom === 'home') params.set('from', nextFrom);
    if (nextCategory) params.set('category', nextCategory);
    replaceWindowSearch(params);
  };

  useEffect(() => {
    if (rawCategory && !category) {
      const next = new URLSearchParams();
      if (from === 'archive' || from === 'home') next.set('from', from);
      replaceWindowSearch(next);
    }
  }, [rawCategory, category, from]);

  const filtered = useMemo(
    () => filterArticlesByCategory(issue.articles, category),
    [issue.articles, category],
  );

  const weeklyFrom = from === 'archive' ? 'archive' : 'home';

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="v2-page v3-weekly">
      <IssueCover
        compact
        issue={issue}
        articles={issue.articles}
        paragraphs={summaryParagraphs}
        linkContext={{ from: 'weekly', weeklyFrom }}
        actions={
          <>
            <Link href="/archive" className="v2-btn v3-btn-line v2-btn--small">
              ← 返回往期归档
            </Link>
            <button type="button" className="v2-btn v3-btn-ink v2-btn--small" onClick={handleShare}>
              {copied ? '已复制' : '分享本期'}
            </button>
          </>
        }
      />

      <SectionHead title="本期文章目录" en="Contents" />
      <div className="v2-toolbar-dock">
        <div className="v2-toolbar v2-toolbar--sticky">
          <div className="v2-filter-row">
            <button
              type="button"
              className={`v2-filter-pill${!category ? ' is-active' : ''}`}
              onClick={() => {
                syncUrl(null);
              }}
            >
              全部 {issue.article_count}
            </button>
            {CATEGORY_ORDER.map((key) => (
              <button
                type="button"
                key={key}
                className={`v2-filter-pill${category === key ? ' is-active' : ''}`}
                onClick={() => {
                  syncUrl(key);
                }}
              >
                {CATEGORY_LABELS[key]} {issue.category_counts[key]}
              </button>
            ))}
          </div>
          <span className="v2-section-meta">
            按编辑部推荐顺序排列 · 共 {filtered.length} 篇深度导读
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="v2-empty">
          本期暂无{category ? CATEGORY_LABELS[category] : ''}文章
        </div>
      ) : (
        <div className="v2-filter-fade v2-article-grid v3-entries" key={category ?? 'all'}>
          {filtered.map((article) => (
            <FeaturedArticleCard
              key={article.id}
              article={article}
              index={issue.articles.indexOf(article) + 1}
              href={buildAppHref(`/article/${article.id}`, {
                from: 'weekly',
                issueId: issue.id,
                issueNumber: issue.issue_number,
                weeklyFrom,
              })}
            />
          ))}
        </div>
      )}

      <div className="v2-pager">
        {prevIssue ? (
          <Link
            href={buildAppHref(`/weekly/${prevIssue.id}`, {
              from: weeklyFrom === 'archive' ? 'archive' : 'home',
            })}
          >
            <span>← 上一期</span>
            <strong>
              {formatIssueLabel(prevIssue)} · {prevIssue.publish_date} 发布
            </strong>
          </Link>
        ) : (
          <div className="v2-pager-placeholder">
            <span>已是最早一期</span>
            <strong>{formatIssueLabel(issue)}</strong>
          </div>
        )}
        {nextIssue ? (
          <Link
            href={buildAppHref(`/weekly/${nextIssue.id}`, {
              from: weeklyFrom === 'archive' ? 'archive' : 'home',
            })}
            className="v3-pager__next"
          >
            <span>下一期 →</span>
            <strong>
              {formatIssueLabel(nextIssue)} · {nextIssue.publish_date} 发布
            </strong>
          </Link>
        ) : (
          <Link href="/archive" className="v3-pager__next">
            <span>全刊归档 →</span>
            <strong>
              查看全部 {publishedCount} 期归档（共 {articleTotal} 篇精选）
            </strong>
          </Link>
        )}
      </div>
      {nextIssue ? (
        <div className="v2-issue-archive-link">
          <Link href="/archive" className="v2-btn v2-btn--ghost">
            查看全部 {publishedCount} 期归档（共 {articleTotal} 篇精选） →
          </Link>
        </div>
      ) : null}
    </div>
  );
}
