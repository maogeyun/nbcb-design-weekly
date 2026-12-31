import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Article, IssueSummary } from '@/types';
import { buildAppHref, type AppLinkContext } from '@/lib/app-link';
import { resolveBanner, resolveSpecialChapters } from '@/lib/banner-core.mjs';
import { formatIssueLabel } from '@/lib/v2-content';
import { coverPhrase, isSpecialIssue, pad2, resolveCoverHeadline, resolveCoverThemes } from '@/lib/v3-editorial';
import { SpecialBadge } from '@/components/v3/SpecialBadge';
import { BannerCard, BannerSummaryCard } from '@/components/v3/banner/BannerCard';
import { IssueBanner } from '@/components/v3/banner/IssueBanner';
import { ArrowUpRight } from '@/components/v3/V3Arrows';

export function IssueCover({
  issue,
  articles,
  paragraphs,
  actions,
  linkContext,
}: {
  issue: IssueSummary;
  articles: Article[];
  paragraphs: string[];
  actions: ReactNode;
  linkContext: AppLinkContext;
}) {
  const number = pad2(issue.issue_number);
  const headline = resolveCoverHeadline(issue, articles);
  const themes = resolveCoverThemes(issue, articles);
  const special = isSpecialIssue(issue);
  const banner = resolveBanner(issue);
  const themeLinks = themes.map((theme) => ({
    ...theme,
    href: buildAppHref(`/article/${theme.articleId}`, {
      ...linkContext,
      issueId: issue.id,
      issueNumber: issue.issue_number,
    }),
  }));

  return (
    <section className="v2-home-hero v3-cover">
      <div className="v3-cover__copy">
        <div className="v3-cover__top v3-only-desk">
          <p className="v3-meta v3-cover__meta">
            {special ? 'SP' : `VOL.${number}`} / {issue.publish_date} / {pad2(issue.article_count)} ESSAYS
          </p>
          <p className="v3-cover__kicker">
            <i aria-hidden="true" />
            {special ? <SpecialBadge issue={issue} variant="home" /> : null}
            {special ? (
              <span className="v3-special-edition">SPECIAL EDITION · {banner.year}</span>
            ) : (
              <>
                {formatIssueLabel(issue)} · 编者按
              </>
            )}
          </p>
        </div>
        <p className="v3-cover__kicker v3-cover__kicker--mob v3-only-mob">
          <i aria-hidden="true" />
          {special ? <SpecialBadge issue={issue} variant="home" /> : null}
          {special ? (
            <span className="v3-special-edition">SPECIAL EDITION · {banner.year}</span>
          ) : (
            <>
              VOL.{number} · {issue.publish_date} · {issue.article_count} 篇深度导读
            </>
          )}
        </p>
        <h1 className="v3-cover__title">
          <span>{headline.lead}</span> <em>{headline.turn}</em>
        </h1>
        {paragraphs.length > 0 ? (
          <div className="v3-cover__lead">
            <div className="v3-cover__lead-label">
              编者导语<span>EDITORIAL</span>
            </div>
            <div className="v3-cover__lead-body">
              {paragraphs.map((paragraph) => (
                <p className="v2-home-hero__summary" key={paragraph}>
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        ) : null}
        <div className="v2-home-hero__actions v3-cover__actions">{actions}</div>
      </div>

      <div className="v3-cover__art">
        <IssueBanner banner={banner}>
          {banner.card && (banner.template !== 'special-2027' || banner.card.items.length > 0) ? (
            <BannerSummaryCard
              template={banner.template}
              card={banner.card}
              chapters={resolveSpecialChapters(issue)}
              href={buildAppHref(`/weekly/${issue.id}`, { from: 'home' })}
              fallbackTitle={coverPhrase(headline)}
            />
          ) : themeLinks.length > 0 ? (
            <BannerCard label="本期阅读主线" variant="themes">
              <div className="mb-card__head">
                <h2 className="mb-card__kicker">
                  本期阅读主线 · {special ? 'SPECIAL EDITION INDEX' : `ISSUE ${number} INDEX`}
                </h2>
                <span className="mb-card__count">{issue.article_count} 篇精读</span>
              </div>
              <ul className="mb-card__themes">
                {themeLinks.map((theme, index) => (
                  <li key={`${theme.articleId}-${index}`}>
                    <Link className="mb-card__theme" href={theme.href} title={`${theme.title} · ${theme.meta}`}>
                      <span className="mb-card__index">{pad2(index + 1)}</span>
                      <strong>{theme.title}</strong>
                      <small>{theme.meta}</small>
                      <ArrowUpRight />
                    </Link>
                  </li>
                ))}
              </ul>
            </BannerCard>
          ) : null}
        </IssueBanner>
      </div>
    </section>
  );
}
