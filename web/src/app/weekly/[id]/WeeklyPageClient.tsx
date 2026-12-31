'use client';

import { useEffect, useMemo, useState, useSyncExternalStore, type MouseEvent } from 'react';
import Link from 'next/link';
import type { Article, ArticleCategory, IssueDetail, IssueSummary } from '@/types';
import { CATEGORY_LABELS, CATEGORY_ORDER } from '@/lib/constants';
import { buildAppHref } from '@/lib/app-link';
import { resolveBanner, resolveSpecialChapters, type SpecialChapter } from '@/lib/banner-core.mjs';
import { filterArticlesByCategory, parseArticleCategory } from '@/lib/article-utils';
import { estimateReadingMinutes, splitCoverSummaryParagraphs } from '@/lib/v2-content';
import {
  coverPhrase,
  formatIssueNavLabel,
  formatIssueYearLabel,
  isSpecialIssue,
  pad2,
  resolveCoverHeadline,
} from '@/lib/v3-editorial';
import { preferredArticleSummary } from '@/lib/search-match';
import {
  getServerSearchSnapshot,
  getWindowSearchSnapshot,
  replaceWindowSearch,
  subscribeWindowSearch,
} from '@/lib/url-state';
import { V2CategoryChip } from '@/components/v2/V2CategoryChip';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight } from '@/components/v3/V3Arrows';
import { SpecialBadge } from '@/components/v3/SpecialBadge';
import { SpecialNotes, SpecialRetrospective } from '@/components/v3/SpecialEditorial';
import { SectionHead } from '@/components/v3/PrintMarks';
import { MastheadArt, MastheadIndex, MastheadStamp, MastheadTrend } from '@/components/v3/banner/SpecialMasthead';
import { useSpineBadgeCategory } from '@/components/v3/SpineBadgeStamp';

function ArticleGrid({
  articles,
  issue,
  weeklyFrom,
}: {
  articles: Article[];
  issue: IssueDetail;
  weeklyFrom: 'archive' | 'home';
}) {
  return (
    <div className="v2-filter-fade v2-article-grid v3-cross-grid">
      {articles.map((article) => (
        <Link
          key={article.id}
          className="v2-article-card v3-cell"
          href={buildAppHref(`/article/${article.id}`, {
            from: 'weekly',
            issueId: issue.id,
            issueNumber: issue.issue_number,
            weeklyFrom,
          })}
        >
          <span className="v3-cell__top">
            <span className="v3-cell__num">{pad2(issue.articles.indexOf(article) + 1)}</span>
            <V2CategoryChip category={article.category} />
          </span>
          <span className="v3-cell__meta">
            {article.source_name} · {article.published_at} · 预计阅读{' '}
            {estimateReadingMinutes(article.introduction)} 分钟
          </span>
          <h2>{article.title}</h2>
          <p>{preferredArticleSummary(article)}</p>
          <span className="v3-cell__go">阅读导读 <ArrowUpRight /></span>
        </Link>
      ))}
    </div>
  );
}

export function WeeklyPageClient({
  issue,
  prevIssue,
  nextIssue,
  publishedCount,
}: {
  issue: IssueDetail;
  prevIssue: IssueSummary | null;
  nextIssue: IssueSummary | null;
  publishedCount: number;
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
  useSpineBadgeCategory(category);
  const from = urlParams.get('from');
  const [expanded, setExpanded] = useState(false);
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

  const issueHref = (id: string) => buildAppHref(`/weekly/${id}`, { from: weeklyFrom });
  const visibleParagraphs = expanded ? summaryParagraphs : summaryParagraphs.slice(0, 1);
  const totalMinutes = filtered.reduce(
    (sum, article) => sum + estimateReadingMinutes(article.introduction),
    0,
  );
  const special = isSpecialIssue(issue);
  const sections = (issue.special_sections ?? []).map((section) => ({
    ...section,
    articles: filtered.filter((article) => section.article_ids.includes(article.id)),
  }));
  const grouped = new Set(sections.flatMap((section) => section.article_ids));
  // 后台后来加入、未归入分区的文章也要出现在「全部」里。
  const ungrouped = filtered.filter((article) => !grouped.has(article.id));
  const banner = useMemo(() => resolveBanner(issue), [issue]);
  const chapters = useMemo(() => resolveSpecialChapters(issue), [issue]);
  const masthead = banner.template === 'special-2027';
  const headline = resolveCoverHeadline(issue, issue.articles);
  const chapterOf = (id: string) => chapters.find((chapter) => chapter.anchor === `chapter-${id}`);

  // 客户端跳转时内容在 Suspense 之后挂载，路由自带的锚点定位会落空。
  useEffect(() => {
    const anchor = window.location.hash.slice(1);
    if (!chapters.some((chapter) => chapter.anchor === anchor)) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(anchor)?.scrollIntoView({ behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [chapters]);

  // 筛选状态下分区不渲染，先回到「全部」再定位。
  const jumpToChapter = (event: MouseEvent<HTMLAnchorElement>, chapter: SpecialChapter) => {
    if (!category || chapter.kind !== 'section') return;
    event.preventDefault();
    syncUrl(null);
    requestAnimationFrame(() => {
      window.location.hash = chapter.anchor;
      document.getElementById(chapter.anchor)?.scrollIntoView();
    });
  };

  return (
    <div className="v2-page v3-weekly">
      <section className={`v3-issue-head${special ? ' is-special' : ''}${masthead ? ' mb-mast' : ''}`}>
        {masthead ? <MastheadStamp banner={banner} /> : null}
        <div className="v3-issue-head__copy">
          <p className="v3-issue-head__kicker">
            <i aria-hidden="true" />
            {special ? <SpecialBadge issue={issue} variant="detail" year={banner.year} /> : <b>ISSUE NO.{pad2(issue.issue_number)}</b>}
            {special ? (
              <span>{issue.article_count} 篇新选文 · {banner.previousYear} 年度回顾</span>
            ) : (
              <span>· {issue.publish_date} 发布</span>
            )}
          </p>
          {masthead ? (
            <h1>
              <span className="mb-mast__name">
                {formatIssueYearLabel(issue)}
                <span className="v3-sr-only"> · </span>
              </span>
              <span className="mb-mast__phrase">{headline.lead}</span>
              <span className="mb-mast__phrase">{coverPhrase(headline).slice(headline.lead.length)}</span>
            </h1>
          ) : (
            <h1>
              {formatIssueYearLabel(issue)} · {coverPhrase(resolveCoverHeadline(issue, issue.articles))}
            </h1>
          )}
          {summaryParagraphs.length > 0 ? (
            <div className="v3-issue-head__lead" id="issue-editorial">
              {visibleParagraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          ) : null}
          {summaryParagraphs.length > 1 ? (
            <button
              type="button"
              className="v3-text-link v3-issue-head__more"
              aria-expanded={expanded}
              aria-controls="issue-editorial"
              onClick={() => setExpanded((open) => !open)}
            >
              {expanded ? '收起编者导语' : '展开完整编者导语'}
              {expanded ? <ArrowUp /> : <ArrowDown />}
            </button>
          ) : null}
        </div>
        {masthead ? <MastheadTrend banner={banner} /> : null}

        {masthead ? <MastheadArt banner={banner} /> : null}
        <aside className={`v3-facts${special ? ' is-special' : ''}`} aria-label={special ? '特刊信息' : '本期信息'}>
          <h2>{special ? 'SPECIAL FACTS · 特刊信息' : '本期信息 · ISSUE FACTS'}</h2>
          <strong className="v3-facts__total">收录 {issue.article_count} 篇</strong>
          <p className="v3-facts__cats">
            {CATEGORY_ORDER.map((key) => `${CATEGORY_LABELS[key]} ${issue.category_counts[key] ?? 0}`).join(
              ' · ',
            )}
          </p>
          <div className="v3-actions">
            {prevIssue ? (
              <Link href={issueHref(prevIssue.id)} className="v2-btn v2-btn--ghost v2-btn--small">
                <ArrowLeft />
                {formatIssueNavLabel(prevIssue)}
              </Link>
            ) : null}
            {nextIssue ? (
              <Link href={issueHref(nextIssue.id)} className="v2-btn v2-btn--ghost v2-btn--small">
                {formatIssueNavLabel(nextIssue)}
                <ArrowRight />
              </Link>
            ) : null}
            <Link href="/archive" className="v2-btn v2-btn--ghost v2-btn--small">
              返回归档
            </Link>
          </div>
        </aside>
        {masthead ? <MastheadIndex chapters={chapters} onJump={jumpToChapter} /> : null}
      </section>

      {issue.editorial_retrospective ? (
        <SpecialRetrospective data={issue.editorial_retrospective} id="chapter-review" />
      ) : null}

      {special ? (
        <div className="v3-special-essays">
          <SectionHead title={`本期 ${issue.article_count} 篇新选文`} en="NEW ESSAYS" />
        </div>
      ) : null}

      <div className="v2-toolbar-dock">
        <div className="v2-toolbar v2-toolbar--sticky">
          <div className="v2-filter-row">
            <button
              type="button"
              className={`v2-filter-pill${!category ? ' is-active' : ''}`}
              aria-pressed={!category}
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
                aria-pressed={category === key}
                onClick={() => {
                  syncUrl(key);
                }}
              >
                {CATEGORY_LABELS[key]} {issue.category_counts[key]}
              </button>
            ))}
          </div>
          <span className="v2-section-meta v3-weekly__total">预计共 {totalMinutes} 分钟</span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="v2-empty">
          本期暂无{category ? CATEGORY_LABELS[category] : ''}文章
        </div>
      ) : !category && (issue.special_sections?.length ?? 0) > 0 ? (
        <div className="v3-special-sections" key="sections">
          {sections.map((section) =>
            section.articles.length === 0 ? null : (
              <section key={section.id} id={`chapter-${section.id}`} className="v3-special-section">
                <h2 className="v3-special-section__title">{chapterOf(section.id)?.label ?? section.title}</h2>
                <ArticleGrid articles={section.articles} issue={issue} weeklyFrom={weeklyFrom} />
              </section>
            ),
          )}
          {ungrouped.length > 0 ? (
            <section className="v3-special-section">
              <h2 className="v3-special-section__title">其他文章</h2>
              <ArticleGrid articles={ungrouped} issue={issue} weeklyFrom={weeklyFrom} />
            </section>
          ) : null}
        </div>
      ) : (
        <ArticleGrid
          key={category ?? 'all'}
          articles={filtered}
          issue={issue}
          weeklyFrom={weeklyFrom}
        />
      )}

      {issue.editorial_notes ? (
        <SpecialNotes data={issue.editorial_notes} id="chapter-notes" />
      ) : null}

      <nav className="v3-issue-bar" aria-label="期次切换">
        {prevIssue ? (
          <Link href={issueHref(prevIssue.id)} className="v3-text-link">
            <ArrowLeft />上一期：{formatIssueYearLabel(prevIssue)}
          </Link>
        ) : (
          <span className="v3-issue-bar__end">已是最早一期</span>
        )}
        {nextIssue ? (
          <Link href={issueHref(nextIssue.id)} className="v3-text-link">
            下一期：{formatIssueYearLabel(nextIssue)}<ArrowRight />
          </Link>
        ) : null}
        <Link href="/archive" className="v3-text-link v3-issue-bar__all">
          浏览全部 {publishedCount} 期归档<ArrowRight />
        </Link>
      </nav>
    </div>
  );
}
