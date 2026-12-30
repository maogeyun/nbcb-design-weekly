import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Article, IssueSummary } from '@/types';
import { buildAppHref, type AppLinkContext } from '@/lib/app-link';
import { formatIssueLabel } from '@/lib/v2-content';
import { pad2, resolveCoverHeadline, resolveCoverThemes } from '@/lib/v3-editorial';
import { OCTOPUS_PATH } from '@/components/v3/octopus-path';
import { RegisterMarks } from '@/components/v3/PrintMarks';

const rings = (cx: number, cy: number, radii: number[]) =>
  radii.map((r) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`).join('');

/** 放大的章鱼画在同一张 SVG 图内，由 viewBox 裁切，任何元素都不越出底版。 */
function plateArtSrc(
  [width, height]: [number, number],
  ratio: string,
  guides: string,
  transform: string,
  offset: string,
): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="${ratio}" fill="none">` +
    `<g stroke="#1A47B8" stroke-width="1" opacity="0.6">${guides}</g>` +
    `<g transform="${transform}"><path d="${OCTOPUS_PATH}" fill="#1A47B8" transform="translate(${offset})"/><path d="${OCTOPUS_PATH}" fill="#FFFFFF"/></g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const PLATE_ART = plateArtSrc(
  [480, 560],
  'xMidYMin slice',
  `${rings(340, 190, [150, 196, 242, 288])}<path d="M340 -10V570M0 190H480" stroke-dasharray="3 5"/>`,
  'translate(92 18) rotate(9 250 260) scale(0.74)',
  '14 12',
);

const BANNER_ART = plateArtSrc(
  [360, 160],
  'xMaxYMid slice',
  `${rings(280, 80, [70, 100, 130])}<path d="M280 -10V170M0 80H360" stroke-dasharray="3 5"/>`,
  'translate(196 -6) rotate(9 100 100) scale(0.3)',
  '16 14',
);

function PlateArt({ banner = false }: { banner?: boolean }) {
  return (
    <span
      className={`v3-plate__art${banner ? ' v3-plate__art--banner' : ''}`}
      style={{ backgroundImage: `url("${banner ? BANNER_ART : PLATE_ART}")` }}
    />
  );
}

export function IssueCover({
  issue,
  articles,
  paragraphs,
  actions,
  compact = false,
  linkContext,
}: {
  issue: IssueSummary;
  articles: Article[];
  paragraphs: string[];
  actions: ReactNode;
  compact?: boolean;
  linkContext: AppLinkContext;
}) {
  const number = pad2(issue.issue_number);
  const headline = resolveCoverHeadline(issue, articles);
  const themes = resolveCoverThemes(issue, articles);
  const visibleParagraphs = compact ? paragraphs.slice(0, 1) : paragraphs;
  const moreParagraphs = compact ? paragraphs.slice(1) : [];

  return (
    <section className={`v2-home-hero v3-cover${compact ? ' v3-cover--compact' : ''}`}>
      <div className="v3-cover__copy">
        <p className="v3-meta v3-cover__meta">
          VOL.{number} / {issue.publish_date} / {pad2(issue.article_count)} ESSAYS
        </p>
        <p className="v3-cover__kicker">
          <i aria-hidden="true" />
          {formatIssueLabel(issue)} · 编者按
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
              {visibleParagraphs.map((paragraph) => (
                <p className="v2-home-hero__summary" key={paragraph}>
                  {paragraph}
                </p>
              ))}
              {moreParagraphs.length > 0 ? (
                <details className="v3-cover__more">
                  <summary>
                    <span className="v3-cover__more-open">展开完整编者按 ↓</span>
                    <span className="v3-cover__more-close">收起编者按 ↑</span>
                  </summary>
                  <div className="v3-cover__lead-body">
                    {moreParagraphs.map((paragraph) => (
                      <p className="v2-home-hero__summary" key={paragraph}>
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </details>
              ) : null}
            </div>
          </div>
        ) : null}
        <div className="v2-home-hero__actions v3-cover__actions">{actions}</div>
      </div>

      <div className={`v3-cover__art${themes.length === 0 ? ' v3-cover__art--solo' : ''}`}>
        <div className="v3-plate" aria-hidden="true">
          {compact ? null : <PlateArt />}
          <PlateArt banner />
          <span className="v3-plate__grid" />
          <span className="v3-plate__label">PLATE {number} / BLUE</span>
        </div>
        {themes.length > 0 ? (
          <aside className="v2-theme-panel v3-vellum" aria-label="本期阅读主线">
            <RegisterMarks />
            <div className="v3-vellum__head">
              <h2>本期阅读主线</h2>
              <span className="v3-meta">CONTENTS / {number}</span>
            </div>
            {themes.map((theme, index) => (
              <Link
                className="v2-theme-item v3-vellum__item"
                key={`${theme.articleId}-${index}`}
                href={buildAppHref(`/article/${theme.articleId}`, {
                  ...linkContext,
                  issueId: issue.id,
                  issueNumber: issue.issue_number,
                })}
              >
                <span className="v2-theme-index">{pad2(index + 1)}</span>
                <span className="v3-vellum__text">
                  <strong>{theme.title}</strong>
                  <small>{theme.meta}</small>
                </span>
                <span className="v3-vellum__go" aria-hidden="true">
                  ↗
                </span>
              </Link>
            ))}
          </aside>
        ) : null}
      </div>
    </section>
  );
}
