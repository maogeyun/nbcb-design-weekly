'use client';

import Link from 'next/link';
import type { Article } from '@/types';
import { buildAppHref } from '@/lib/app-link';
import { pad2, resolveMiniFlow } from '@/lib/v3-editorial';
import { CATEGORY_LABELS } from '@/lib/constants';
import { V2CategoryChip } from '@/components/v2/V2CategoryChip';
import { SectionHead } from '@/components/v3/PrintMarks';
import { FeaturedLeadCard } from './FeaturedLeadCard';
import { READINGS_ANCHOR } from './HomeHeroBanner';
import { ArrowUpRight } from '@/components/v3/V3Arrows';

interface FeaturedArticlesSectionProps {
  issueId: string;
  issueNumber: number;
  issueArticleCount: number;
  articles: Article[];
  special?: boolean;
}

function SecondaryReading({
  article,
  index,
  href,
}: {
  article: Article;
  index: number;
  href: string;
}) {
  const flow = resolveMiniFlow(article);
  return (
    <article className={`v3-second v3-second--${index}`}>
      <div className="v3-second__top">
        <span className="v3-second__num">{pad2(index)}</span>
        <div className="v3-second__meta v3-only-desk">
          <V2CategoryChip category={article.category} />
          <span>{article.published_at}</span>
        </div>
        <Link
          href={href}
          className="v3-second__cat v3-only-mob"
          aria-label={`阅读：${article.title}`}
        >
          {CATEGORY_LABELS[article.category]}<ArrowUpRight />
        </Link>
      </div>
      <h3>
        <Link href={href}>{article.title}</Link>
      </h3>
      <p>{article.introduction}</p>
      <Link href={href} className="v3-second__foot" aria-label={`阅读：${article.title}`}>
        <span className="v3-miniflow">
          {flow.steps.length === 0 ? '阅读全文' : null}
          {flow.steps.map((step, stepIndex) => (
            <b key={`${step}-${stepIndex}`}>
              {stepIndex > 0 ? <i aria-hidden="true">{flow.linked ? '→' : '·'}</i> : null}
              <span>{step}</span>
            </b>
          ))}
        </span>
        <span className="v3-second__go" aria-hidden="true">
          <ArrowUpRight />
        </span>
      </Link>
    </article>
  );
}

export function FeaturedArticlesSection({
  issueId,
  issueNumber,
  issueArticleCount,
  articles,
  special = false,
}: FeaturedArticlesSectionProps) {
  if (articles.length === 0) return null;
  const [lead, ...rest] = articles;

  return (
    <section id={READINGS_ANCHOR} className="v3-readings">
      <SectionHead
        title="本期重点精读"
        en="Selected readings"
        extra={
          <Link href={buildAppHref(`/weekly/${issueId}`, { from: 'home' })} className="v3-text-link v3-meta">
            {special ? 'SP' : `VOL.${pad2(issueNumber)}`} · 共 {issueArticleCount} 篇深度导读
          </Link>
        }
      />
      <div className={`v2-featured-grid v3-spread${rest.length === 0 ? ' v3-spread--solo' : ''}`}>
        <FeaturedLeadCard
          article={lead}
          issueId={issueId}
          issueNumber={issueNumber}
          special={special}
        />
        {rest.length > 0 ? (
          <div className="v2-featured-stack v3-spread__side" data-featured-stack="true">
            {rest.map((article, index) => (
              <SecondaryReading
                key={article.id}
                article={article}
                index={index + 2}
                href={buildAppHref(`/article/${article.id}`, { from: 'home', issueId, issueNumber })}
              />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
