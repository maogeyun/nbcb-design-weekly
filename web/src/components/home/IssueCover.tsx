import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Article, IssueSummary } from '@/types';
import { buildAppHref, type AppLinkContext } from '@/lib/app-link';
import { formatIssueLabel } from '@/lib/v2-content';
import { isSpecialIssue, issueYear, pad2, resolveCoverHeadline, resolveCoverThemes } from '@/lib/v3-editorial';
import { SpecialBadge } from '@/components/v3/SpecialBadge';
import { OCTOPUS_PATH } from '@/components/v3/octopus-path';
import { RegisterMarks } from '@/components/v3/PrintMarks';
import { ArrowUpRight } from '@/components/v3/V3Arrows';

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
  [640, 360],
  'xMaxYMin slice',
  `${rings(480, 170, [130, 176, 222, 268, 314])}<path d="M480 -10V370M0 170H640" stroke-dasharray="3 5"/>`,
  'translate(360 56) rotate(6 160 160) scale(0.46)',
  '14 12',
);

const BANNER_ART = plateArtSrc(
  [360, 160],
  'xMaxYMid slice',
  `${rings(280, 80, [70, 100, 130])}<path d="M280 -10V170M0 80H360" stroke-dasharray="3 5"/>`,
  'translate(214 2) rotate(6 100 100) scale(0.27)',
  '16 14',
);

/** 特刊移动版：章鱼缩小下移，给左上角单行标注留出纯色底。 */
const SPECIAL_BANNER_ART = plateArtSrc(
  [360, 160],
  'xMaxYMid slice',
  `${rings(290, 100, [70, 100, 130])}<path d="M290 -10V170M0 100H360" stroke-dasharray="3 5"/>`,
  'translate(236 30) rotate(6 100 100) scale(0.23)',
  '16 14',
);

function PlateArt({ banner = false, special = false }: { banner?: boolean; special?: boolean }) {
  const art = banner ? (special ? SPECIAL_BANNER_ART : BANNER_ART) : PLATE_ART;
  return (
    <span
      className={`v3-plate__art${banner ? ' v3-plate__art--banner' : ''}`}
      style={{ backgroundImage: `url("${art}")` }}
    />
  );
}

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
              <span className="v3-special-edition">SPECIAL EDITION · 2027</span>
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
            <span className="v3-special-edition">SPECIAL EDITION · 2027</span>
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

      <div className={`v3-cover__art${themes.length === 0 ? ' v3-cover__art--solo' : ''}`}>
        <div className="v3-plate" aria-hidden="true">
          <PlateArt />
          <PlateArt banner special={special} />
          <span className="v3-plate__grid" />
          <span className="v3-plate__label">
            {special ? (
              <>
                <span className="v3-only-desk">SPECIAL ED.</span>
                <span className="v3-only-desk">2027</span>
                <span className="v3-only-mob">SPECIAL ED. · 2027</span>
              </>
            ) : (
              <>
                <span>PLATE {number} / COBALT BLUE</span>
                <span className="v3-only-desk">RISO PRINT · ED. {issueYear(issue)}</span>
              </>
            )}
          </span>
        </div>
        {themes.length > 0 ? (
          <aside className="v2-theme-panel v3-vellum" aria-label="本期阅读主线">
            <RegisterMarks />
            <div className="v3-vellum__head">
              <h2>本期阅读主线 · {special ? 'SPECIAL EDITION INDEX' : `ISSUE ${number} INDEX`}</h2>
              <span className="v3-vellum__count v3-only-desk">{issue.article_count} 篇精读</span>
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
                  <ArrowUpRight />
                </span>
              </Link>
            ))}
          </aside>
        ) : null}
      </div>
    </section>
  );
}
