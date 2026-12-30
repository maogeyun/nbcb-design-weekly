'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { ArticleCategory, IssueSummary, Skill } from '@/types';
import { CATEGORY_LABELS, CATEGORY_ORDER } from '@/lib/constants';
import { parseArticleCategory } from '@/lib/article-utils';
import { buildAppHref } from '@/lib/app-link';
import { fetchPublishedIssues, fetchSkillsList } from '@/lib/public-data-client';
import { formatIssueLabel, padIssueNumber } from '@/lib/v2-content';
import {
  getServerSearchSnapshot,
  getWindowSearchSnapshot,
  replaceWindowSearch,
  subscribeWindowSearch,
} from '@/lib/url-state';
import { IconSearch } from '@/components/v2/PublicIcons';

type ArchiveFilter = 'all' | 'year' | ArticleCategory;

function isCategoryFilter(filter: ArchiveFilter): filter is ArticleCategory {
  return filter !== 'all' && filter !== 'year';
}

function issueCategoryCount(issue: IssueSummary, category: ArticleCategory): number {
  return issue.category_counts[category] ?? 0;
}

function formatCategoryBits(issue: IssueSummary): string {
  return CATEGORY_ORDER.filter((key) => issueCategoryCount(issue, key) > 0)
    .map((key) => `${CATEGORY_LABELS[key]} ${issueCategoryCount(issue, key)}`)
    .join(' · ');
}

export default function ArchivePage() {
  const [issues, setIssues] = useState<IssueSummary[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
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

  const applyFilter = (next: ArchiveFilter) => {
    setYearOnly(next === 'year');
    const params = new URLSearchParams();
    if (next !== 'all' && next !== 'year') params.set('category', next);
    replaceWindowSearch(params);
  };

  useEffect(() => {
    Promise.all([fetchPublishedIssues(), fetchSkillsList()])
      .then(([issueList, skillList]) => {
        setIssues(issueList ?? []);
        setSkills(skillList ?? []);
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

  const showLatestFeature = Boolean(latest && filter === 'all' && !query.trim());
  const grouped = useMemo(() => {
    const map = new Map<string, IssueSummary[]>();
    for (const issue of visible) {
      if (showLatestFeature && latest && issue.id === latest.id) continue;
      const year = issue.publish_date.slice(0, 4);
      const list = map.get(year) ?? [];
      list.push(issue);
      map.set(year, list);
    }
    return Array.from(map.entries()).filter(([, yearIssues]) => yearIssues.length > 0);
  }, [visible, showLatestFeature, latest]);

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
    <div className="v2-page">
      <div className="v2-archive-hero">
        <div>
          <h1 className="v2-page-title">往期周刊归档</h1>
          <p className="v2-page-desc">
            按期次浏览宁波银行 UED 历期精选，支持按主题与关键词快速定位。
          </p>
        </div>
        <div className="v2-stat-row">
          <div className="v2-stat-card v2-glass-2">
            <strong>{padIssueNumber(published.length)}</strong>
            <span>期 累计发布</span>
          </div>
          <div className="v2-stat-card v2-glass-2">
            <strong>{articleTotal}</strong>
            <span>篇 精选文章</span>
          </div>
          <div className="v2-stat-card v2-glass-2">
            <strong>{skills.length}</strong>
            <span>项 UED 技能</span>
          </div>
        </div>
      </div>

      <div className="v2-toolbar v2-glass-2">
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
            placeholder={`在 ${published.length} 期 ${articleTotal} 篇文章中筛选关键词...`}
          />
        </label>
      </div>

      {showLatestFeature && latest ? (
        <Link
          href={buildAppHref(`/weekly/${latest.id}`, { from: 'archive' })}
          className="v2-issue-feature v2-glass-3"
        >
          <div className="v2-issue-badge v2-issue-badge--solid">
            {padIssueNumber(latest.issue_number)}
            <small>最新期</small>
          </div>
          <div>
            <h2>
              {formatIssueLabel(latest)}{' '}
              <span className="v2-section-meta">
                {latest.publish_date} · {latest.article_count} 篇文章
                {formatCategoryBits(latest) ? `（${formatCategoryBits(latest)}）` : ''}
              </span>
            </h2>
            {latest.cover_summary?.trim() ? <p>{latest.cover_summary.trim()}</p> : null}
          </div>
          <span className="v2-btn v2-btn--ghost v2-btn--small">阅读本期 →</span>
        </Link>
      ) : null}

      {grouped.length === 0 && !showLatestFeature ? (
        <div className="v2-empty">暂无匹配的已发布周刊</div>
      ) : (
        grouped.map(([year, yearIssues]) => (
          <section key={year}>
            <h2 className="v2-year-label">
              {year}
              <span>{yearCountLabel(yearIssues)}</span>
            </h2>
            <div className="v2-issue-list">
              {yearIssues.map((issue) => {
                const isLatest = latest?.id === issue.id;
                const categoryCount = isCategoryFilter(filter)
                  ? issueCategoryCount(issue, filter)
                  : issue.article_count;
                return (
                  <Link
                    key={issue.id}
                    href={buildAppHref(`/weekly/${issue.id}`, { from: 'archive' })}
                    className={`v2-issue-row ${isLatest ? 'v2-glass-3' : 'v2-glass-2'}`}
                  >
                    <div
                      className={`v2-issue-badge${isLatest ? ' v2-issue-badge--solid' : ''}`}
                    >
                      {padIssueNumber(issue.issue_number)}
                    </div>
                    <div>
                      <h3>
                        {formatIssueLabel(issue)}{' '}
                        <span className="v2-section-meta">
                          {issue.publish_date}
                          {formatCategoryBits(issue) ? ` · ${formatCategoryBits(issue)}` : ''}
                        </span>
                      </h3>
                      {issue.cover_summary?.trim() ? (
                        <p>{issue.cover_summary.trim()}</p>
                      ) : null}
                    </div>
                    <span
                      className={`v2-section-meta v2-issue-row__count${isCategoryFilter(filter) ? ' v2-issue-row__count--filtered' : ''}`}
                    >
                      {isCategoryFilter(filter)
                        ? `${categoryCount} 篇${CATEGORY_LABELS[filter]} →`
                        : `${issue.article_count} 篇 →`}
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
            : `已显示全部 ${visible.length} 期归档`}
        </p>
      ) : null}
    </div>
  );
}
