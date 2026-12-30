'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import type { ArticleCategory, IssueDetail, IssueSummary } from '@/types';
import { CATEGORY_LABELS, CATEGORY_ORDER } from '@/lib/constants';
import { buildAppHref } from '@/lib/app-link';
import { filterArticlesByCategory, parseArticleCategory } from '@/lib/article-utils';
import {
  formatIssueLabel,
  padIssueNumber,
  resolveReadingThemes,
  splitCoverSummaryParagraphs,
} from '@/lib/v2-content';
import {
  getServerSearchSnapshot,
  getWindowSearchSnapshot,
  replaceWindowSearch,
  subscribeWindowSearch,
} from '@/lib/url-state';
import { V2CategoryChip } from '@/components/v2/V2CategoryChip';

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
  const themes = resolveReadingThemes(issue);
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
    <div className="v2-page">
      <section
        className={`v2-home-hero v2-glass-3${themes.length === 0 ? ' v2-home-hero--solo' : ''}`}
      >
        <div>
          <div className="v2-issue-hero-head">
            <div className="v2-issue-badge v2-issue-badge--solid">
              {padIssueNumber(issue.issue_number)}
              <small>本期</small>
            </div>
            <div>
              <h1 className="v2-page-title">{formatIssueLabel(issue)}</h1>
              <p className="v2-page-desc">
                {issue.publish_date} 发布 · 共 {issue.article_count} 篇精选 · {CATEGORY_LABELS.ui_design}{' '}
                {issue.category_counts.ui_design} / {CATEGORY_LABELS.design_experience}{' '}
                {issue.category_counts.design_experience} / {CATEGORY_LABELS.ai_frontier}{' '}
                {issue.category_counts.ai_frontier}
              </p>
            </div>
            <div className="v2-home-hero__actions" style={{ marginTop: 0 }}>
              <Link href="/archive" className="v2-btn v2-btn--ghost v2-btn--small">
                ← 返回往期归档
              </Link>
              <button
                type="button"
                className="v2-btn v2-btn--ghost v2-btn--small"
                onClick={handleShare}
              >
                {copied ? '已复制' : '分享本期'}
              </button>
            </div>
          </div>
          {summaryParagraphs.length > 0 ? (
            <div className="v2-issue-lead">
              <div className="v2-kicker">卷首导语</div>
              {summaryParagraphs.map((paragraph) => (
                <p className="v2-home-hero__summary" key={paragraph}>
                  {paragraph}
                </p>
              ))}
            </div>
          ) : null}
        </div>
        {themes.length > 0 ? (
          <aside className="v2-theme-panel v2-glass-2">
            <h2>本期阅读主线</h2>
            {themes.map((theme, index) => (
              <div className="v2-theme-item" key={`${theme.title}-${index}`}>
                <span className="v2-theme-index">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <strong>{theme.title}</strong>
                  <span>{theme.subtitle}</span>
                </div>
              </div>
            ))}
          </aside>
        ) : null}
      </section>

      <div className="v2-toolbar-dock">
        <div className="v2-toolbar v2-toolbar--sticky v2-glass-2">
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
        <div className="v2-filter-fade v2-article-grid" key={category ?? 'all'}>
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
                <span>{article.published_at.slice(5)}</span>
              </div>
              <h3>{article.title}</h3>
              <p>{article.introduction}</p>
              <div className="v2-article-card__foot">
                <span>{article.source_name}</span>
                <span className="v2-link-more">查看导读</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="v2-pager">
        {prevIssue ? (
          <Link
            href={buildAppHref(`/weekly/${prevIssue.id}`, {
              from: weeklyFrom === 'archive' ? 'archive' : 'home',
            })}
            className="v2-glass-2"
          >
            <span>← 上一期</span>
            <strong>
              {formatIssueLabel(prevIssue)} · {prevIssue.publish_date} 发布
            </strong>
          </Link>
        ) : (
          <div className="v2-glass-2 v2-pager-placeholder">
            <span>已是最早一期</span>
            <strong>{formatIssueLabel(issue)}</strong>
          </div>
        )}
        {nextIssue ? (
          <Link
            href={buildAppHref(`/weekly/${nextIssue.id}`, {
              from: weeklyFrom === 'archive' ? 'archive' : 'home',
            })}
            className="v2-glass-2"
            style={{ textAlign: 'right' }}
          >
            <span>下一期 →</span>
            <strong>
              {formatIssueLabel(nextIssue)} · {nextIssue.publish_date} 发布
            </strong>
          </Link>
        ) : (
          <Link href="/archive" className="v2-glass-2" style={{ textAlign: 'right' }}>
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
