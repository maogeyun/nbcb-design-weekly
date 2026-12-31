'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { ArticleCategory, IssueSummary } from '@/types';
import { CATEGORY_LABELS, CATEGORY_ORDER } from '@/lib/constants';
import { parseArticleCategory } from '@/lib/article-utils';
import { buildAppHref } from '@/lib/app-link';
import { fetchPublishedIssues } from '@/lib/public-data-client';
import { padIssueNumber } from '@/lib/v2-content';
import { formatIssueYearLabel, isSpecialIssue, resolveStoredCoverPhrase } from '@/lib/v3-editorial';
import { SpecialBadge } from '@/components/v3/SpecialBadge';
import {
  getServerSearchSnapshot,
  getWindowSearchSnapshot,
  replaceWindowSearch,
  subscribeWindowSearch,
} from '@/lib/url-state';
import { IconSearch } from '@/components/v2/PublicIcons';
import { ArrowRight } from '@/components/v3/V3Arrows';
import { useSpineBadgeCategory } from '@/components/v3/SpineBadgeStamp';

type ArchiveFilter = 'all' | 'year' | ArticleCategory;

function isCategoryFilter(filter: ArchiveFilter): filter is ArticleCategory {
  return filter !== 'all' && filter !== 'year';
}

function issueCategoryCount(issue: IssueSummary, category: ArticleCategory): number {
  return issue.category_counts[category] ?? 0;
}

const COUNT_TONE: Record<ArticleCategory, string> = {
  ui_design: 'ui',
  design_experience: 'experience',
  ai_frontier: 'ai',
};

export default function ArchivePage() {
  const [issues, setIssues] = useState<IssueSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const search = useSyncExternalStore(
    subscribeWindowSearch,
    getWindowSearchSnapshot,
    getServerSearchSnapshot,
  );
  const urlParams = useMemo(
    () => new URLSearchParams(search.startsWith('?') ? search.slice(1) : search),
    [search],
  );
  const urlCategory = parseArticleCategory(urlParams.get('category'));
  const [yearOnly, setYearOnly] = useState(false);
  const [query, setQuery] = useState('');
  const filter: ArchiveFilter = yearOnly ? 'year' : (urlCategory ?? 'all');
  useSpineBadgeCategory(isCategoryFilter(filter) ? filter : null);

  const applyFilter = (next: ArchiveFilter) => {
    setYearOnly(next === 'year');
    const params = new URLSearchParams();
    if (next !== 'all' && next !== 'year') params.set('category', next);
    replaceWindowSearch(params);
  };

  useEffect(() => {
    fetchPublishedIssues()
      .then((issueList) => {
        setIssues(issueList ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const published = useMemo(
    () => issues.filter((issue) => issue.status === 'published'),
    [issues],
  );
  const latest = published[0] ?? null;
  const years = useMemo(
    () =>
      Array.from(
        new Set(published.map((issue) => issue.publish_date.slice(0, 4))),
      ).sort((a, b) => Number(b) - Number(a)),
    [published],
  );
  const articleTotal = published.reduce((sum, issue) => sum + issue.article_count, 0);

  const visible = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return published.filter((issue) => {
      if (filter === 'year' && years[0] && !issue.publish_date.startsWith(years[0])) {
        return false;
      }
      if (isCategoryFilter(filter) && issueCategoryCount(issue, filter) <= 0) {
        return false;
      }
      if (!keyword) return true;
      const haystack = [
        issue.title,
        issue.special_badge ?? '',
        resolveStoredCoverPhrase(issue.id) ?? '',
        issue.cover_summary ?? '',
        String(issue.issue_number),
        issue.publish_date,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(keyword);
    });
  }, [published, filter, query, years]);

  const visibleArticleCount = useMemo(() => {
    if (isCategoryFilter(filter)) {
      return visible.reduce((sum, issue) => sum + issueCategoryCount(issue, filter), 0);
    }
    return visible.reduce((sum, issue) => sum + issue.article_count, 0);
  }, [visible, filter]);

  const grouped = useMemo(() => {
    const map = new Map<string, IssueSummary[]>();
    for (const issue of visible) {
      const year = issue.publish_date.slice(0, 4);
      const list = map.get(year) ?? [];
      list.push(issue);
      map.set(year, list);
    }
    return Array.from(map.entries()).filter(([, yearIssues]) => yearIssues.length > 0);
  }, [visible]);

  if (loading) {
    return <div className="v2-loading">正在加载归档…</div>;
  }

  const yearCountLabel = (yearIssues: IssueSummary[]) => {
    if (isCategoryFilter(filter)) {
      const count = yearIssues.reduce(
        (sum, issue) => sum + issueCategoryCount(issue, filter),
        0,
      );
      return `共 ${yearIssues.length} 期 · ${count} 篇${CATEGORY_LABELS[filter]}`;
    }
    return `共 ${yearIssues.length} 期 · ${yearIssues.reduce((sum, issue) => sum + issue.article_count, 0)} 篇文章`;
  };

  return (
    <div className="v2-page v3-archive">
      <div className="v2-archive-hero v3-archive__hero">
        <div>
          <h1 className="v2-page-title">
            往期归档 <em lang="en">Archive</em>
          </h1>
          <p className="v2-page-desc">
            按期次浏览摸鱼周刊历期精选，支持按主题与关键词快速定位。
          </p>
        </div>
        {years[0] ? (
          <div className="v3-archive__year">
            <em>{years[0]}</em>
            <span>
              共 {published.length} 期 · {articleTotal} 篇文章
            </span>
          </div>
        ) : null}
      </div>

      <div className="v2-toolbar" data-spine-anchor="archive-filter">
        <div className="v2-filter-row">
          <button
            type="button"
            className={`v2-filter-pill${filter === 'all' ? ' is-active' : ''}`}
            onClick={() => applyFilter('all')}
          >
            全部期次
          </button>
          {years[0] ? (
            <button
              type="button"
              className={`v2-filter-pill${filter === 'year' ? ' is-active' : ''}`}
              onClick={() => applyFilter('year')}
            >
              {years[0]} 年
            </button>
          ) : null}
          {CATEGORY_ORDER.map((key) => (
            <button
              type="button"
              key={key}
              className={`v2-filter-pill${filter === key ? ' is-active' : ''}`}
              onClick={() => applyFilter(key)}
            >
              {CATEGORY_LABELS[key]}
            </button>
          ))}
        </div>
        <label className="v2-toolbar__search">
          <IconSearch size={15} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`筛选 ${published.length} 期 ${articleTotal} 篇文章...`}
            aria-label="筛选归档"
          />
        </label>
      </div>

      {grouped.length === 0 ? (
        <div className="v2-empty">暂无匹配的已发布周刊</div>
      ) : (
        grouped.map(([year, yearIssues]) => (
          <section key={year}>
            {years.length > 1 ? (
              <h2 className="v2-year-label">
                <em>{year}</em>
                <span>{yearCountLabel(yearIssues)}</span>
              </h2>
            ) : null}
            <div className="v2-issue-list">
              {yearIssues.map((issue) => {
                const isLatest = latest?.id === issue.id;
                const phrase = resolveStoredCoverPhrase(issue.id);
                const categoryCount = isCategoryFilter(filter)
                  ? issueCategoryCount(issue, filter)
                  : issue.article_count;
                return (
                  <Link
                    key={issue.id}
                    href={buildAppHref(`/weekly/${issue.id}`, { from: 'archive' })}
                    className={`v2-issue-row${isLatest ? ' is-latest' : ''}${isSpecialIssue(issue) ? ' is-special' : ''}`}
                  >
                    <div className="v2-issue-badge">
                      {isSpecialIssue(issue) ? '特' : padIssueNumber(issue.issue_number)}
                    </div>
                    <div className="v3-issue-body">
                      <h3>
                        <span>
                          {isSpecialIssue(issue)
                            ? `${formatIssueYearLabel(issue)}${phrase ? ` · ${phrase}` : ''}`
                            : phrase
                              ? `第 ${issue.issue_number} 期 · ${phrase}`
                              : issue.title?.trim() || formatIssueYearLabel(issue)}
                        </span>
                        {isLatest ? <span className="v3-latest-mark">最新一期</span> : null}
                        <SpecialBadge issue={issue} variant="archive" />
                      </h3>
                      <div className="v3-issue-meta">
                        <span>{issue.publish_date}</span>
                        {CATEGORY_ORDER.filter((key) => issueCategoryCount(issue, key) > 0).map((key) => (
                          <span key={key} className={`v3-issue-cat v3-issue-cat--${COUNT_TONE[key]}`}>
                            <i aria-hidden="true" />
                            {CATEGORY_LABELS[key]} {issueCategoryCount(issue, key)}
                          </span>
                        ))}
                      </div>
                      {issue.cover_summary?.trim() ? (
                        <p>{issue.cover_summary.trim()}</p>
                      ) : null}
                    </div>
                    <span
                      className={`v2-section-meta v2-issue-row__count${isCategoryFilter(filter) ? ' v2-issue-row__count--filtered' : ''}`}
                    >
                      {isCategoryFilter(filter)
                        ? `${categoryCount} 篇${CATEGORY_LABELS[filter]}`
                        : `${issue.article_count} 篇`}{' '}
                      <ArrowRight />
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        ))
      )}

      {published.length > 0 ? (
        <p className="v2-section-meta" style={{ textAlign: 'center' }}>
          {isCategoryFilter(filter)
            ? `已显示 ${visible.length} 期 · ${visibleArticleCount} 篇${CATEGORY_LABELS[filter]}`
            : `已显示 ${visible.length} 期 · ${visibleArticleCount} 篇文章`}
        </p>
      ) : null}
    </div>
  );
}
