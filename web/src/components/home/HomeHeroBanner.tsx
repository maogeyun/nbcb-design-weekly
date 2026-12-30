'use client';

import Link from 'next/link';
import type { Article, IssueHomePreview } from '@/types';
import { SITE_TAGLINE } from '@/lib/constants';
import { buildAppHref } from '@/lib/app-link';
import {
  formatIssueLabel,
  resolveHomeReadingThemes,
  truncateHomeSummary,
} from '@/lib/v2-content';

interface HomeHeroBannerProps {
  issue: IssueHomePreview;
  archiveCount: number;
  articles: Article[];
}

export function HomeHeroBanner({
  issue,
  archiveCount,
  articles,
}: HomeHeroBannerProps) {
  const themes = resolveHomeReadingThemes(issue, articles);
  const summary = issue.cover_summary?.trim()
    ? truncateHomeSummary(issue.cover_summary)
    : '';

  return (
    <section
      className={`v2-home-hero v2-glass-1${themes.length === 0 ? ' v2-home-hero--solo' : ''}`}
    >
      <div>
        <div className="v2-kicker">
          <span className="v2-dot" />
          最新一期 · {formatIssueLabel(issue)}
          <span className="v2-section-meta">
            {issue.publish_date} 发布 · 收录 {issue.article_count} 篇精选
          </span>
        </div>
        <h1>{SITE_TAGLINE}</h1>
        {summary ? <p className="v2-home-hero__summary">{summary}</p> : null}
        <div className="v2-home-hero__actions">
          <Link href={`/weekly/${issue.id}`} className="v2-btn v2-btn--primary">
            阅读第 {issue.issue_number} 期
          </Link>
          <Link href="/archive" className="v2-btn v2-btn--ghost">
            浏览全部 {archiveCount} 期归档
          </Link>
        </div>
      </div>
      {themes.length > 0 ? (
        <aside className="v2-theme-panel v2-glass-3">
          <h2>本期阅读主线</h2>
          {themes.map((theme, index) => {
            const body = (
              <>
                <span className="v2-theme-index">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <strong>{theme.title}</strong>
                  <span>{theme.subtitle}</span>
                </div>
              </>
            );
            if (theme.articleId) {
              return (
                <Link
                  className="v2-theme-item"
                  key={`${theme.title}-${index}`}
                  href={buildAppHref(`/article/${theme.articleId}`, {
                    from: 'home',
                    issueId: issue.id,
                    issueNumber: issue.issue_number,
                  })}
                >
                  {body}
                </Link>
              );
            }
            return (
              <div className="v2-theme-item" key={`${theme.title}-${index}`}>
                {body}
              </div>
            );
          })}
        </aside>
      ) : null}
    </section>
  );
}
