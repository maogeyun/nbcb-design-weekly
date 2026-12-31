'use client';

import { TitleAside } from '@/components/v3/PrintMarks';
import { localizedTextMatches } from '@/lib/search-match';
import { useLocalizedIssues, useI18n } from '@/components/providers/I18nProvider';
import Link from 'next/link';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { ArticleCategory, IssueSummary } from '@/types';
import { CATEGORY_ORDER } from '@/lib/constants';
import { parseArticleCategory } from '@/lib/article-utils';
import { buildAppHref } from '@/lib/app-link';
import { fetchPublishedIssues } from '@/lib/public-data-client';
import { padIssueNumber } from '@/lib/v2-content';
import { formatIssueYearLabel, isSpecialIssue, resolveStoredCoverPhrase, specialBadgeLabel } from '@/lib/v3-editorial';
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
  const i18n = useI18n();
  const { t } = i18n;
  const [rawIssues, setIssues] = useState<IssueSummary[]>([]);
  const issues = useLocalizedIssues(rawIssues);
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
        resolveStoredCoverPhrase(issue.id, issue) ?? '',
        issue.cover_summary ?? '',
        String(issue.issue_number),
        issue.publish_date,
      ]
        .join(' ')
        .toLowerCase();
      if (i18n.locale === 'zh') return haystack.includes(keyword);
      const localized = [
        haystack,
        formatIssueYearLabel(issue, i18n.locale),
        i18n.issue(issue.issue_number),
        specialBadgeLabel(issue, i18n.locale) ?? '',
        i18n.date(issue.publish_date),
      ].join(' ');
      return localizedTextMatches(localized, keyword, i18n.locale);
    });
  }, [published, filter, query, years, i18n]);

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
    return <div className="v2-loading">{t('正在加载归档…')}</div>;
  }

  const yearCountLabel = (yearIssues: IssueSummary[]) => {
    if (isCategoryFilter(filter)) {
      const count = yearIssues.reduce(
        (sum, issue) => sum + issueCategoryCount(issue, filter),
        0,
      );
      return t('共 {issues} 期 · {n} 篇{category}', { issues: yearIssues.length, n: count, category: i18n.category(filter) });
    }
    return t('共 {issues} 期 · {n} 篇文章', {
      issues: yearIssues.length,
      n: yearIssues.reduce((sum, issue) => sum + issue.article_count, 0),
    });
  };

  return (
    <div className="v2-page v3-archive">
      <div className="v2-archive-hero v3-archive__hero">
        <div>
          <h1 className="v2-page-title">
            {t('往期归档')} <TitleAside en="Archive" />
          </h1>
          <p className="v2-page-desc">
            {t('按期次浏览摸鱼周刊历期精选，支持按主题与关键词快速定位。')}
          </p>
        </div>
        {years[0] ? (
          <div className="v3-archive__year">
            <em>{years[0]}</em>
            <span>
              {t('共 {issues} 期 · {n} 篇文章', { issues: published.length, n: articleTotal })}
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
            {t('全部期次')}
          </button>
          {years[0] ? (
            <button
              type="button"
              className={`v2-filter-pill${filter === 'year' ? ' is-active' : ''}`}
              onClick={() => applyFilter('year')}
            >
              {t('{year} 年', { year: years[0] })}
            </button>
          ) : null}
          {CATEGORY_ORDER.map((key) => (
            <button
              type="button"
              key={key}
              className={`v2-filter-pill${filter === key ? ' is-active' : ''}`}
              onClick={() => applyFilter(key)}
            >
              {i18n.category(key)}
            </button>
          ))}
        </div>
        <label className="v2-toolbar__search">
          <IconSearch size={15} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('筛选 {issues} 期 {n} 篇文章...', { issues: published.length, n: articleTotal })}
            aria-label={t('筛选归档')}
          />
        </label>
      </div>

      {grouped.length === 0 ? (
        <div className="v2-empty">{t('暂无匹配的已发布周刊')}</div>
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
                const phrase = resolveStoredCoverPhrase(issue.id, issue);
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
                      {isSpecialIssue(issue) ? t('特') : padIssueNumber(issue.issue_number)}
                    </div>
                    <div className="v3-issue-body">
                      <h3>
                        <span>
                          {isSpecialIssue(issue)
                            ? `${formatIssueYearLabel(issue, i18n.locale)}${phrase ? ` · ${phrase}` : ''}`
                            : phrase
                              ? `${i18n.issue(issue.issue_number)} · ${phrase}`
                              : i18n.issueText(issue.title?.trim() ?? '') || formatIssueYearLabel(issue, i18n.locale)}
                        </span>
                        {isLatest ? <span className="v3-latest-mark">{t('最新一期')}</span> : null}
                        <SpecialBadge issue={issue} variant="archive" />
                      </h3>
                      <div className="v3-issue-meta">
                        <span>{i18n.date(issue.publish_date)}</span>
                        {CATEGORY_ORDER.filter((key) => issueCategoryCount(issue, key) > 0).map((key) => (
                          <span key={key} className={`v3-issue-cat v3-issue-cat--${COUNT_TONE[key]}`}>
                            <i aria-hidden="true" />
                            {i18n.category(key)} {issueCategoryCount(issue, key)}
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
                        ? t('{n} 篇{category}', { n: categoryCount, category: i18n.category(filter) })
                        : t('{n} 篇', { n: issue.article_count })}{' '}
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
            ? t('已显示 {issues} 期 · {n} 篇{category}', {
                issues: visible.length,
                n: visibleArticleCount,
                category: i18n.category(filter),
              })
            : t('已显示 {issues} 期 · {n} 篇文章', { issues: visible.length, n: visibleArticleCount })}
        </p>
      ) : null}
    </div>
  );
}
