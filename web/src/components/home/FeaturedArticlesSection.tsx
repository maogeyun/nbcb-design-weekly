'use client';

import Link from 'next/link';
import type { Article } from '@/types';
import { buildAppHref } from '@/lib/app-link';
import { pad2, resolveMiniFlow } from '@/lib/v3-editorial';
import { V2CategoryChip } from '@/components/v2/V2CategoryChip';
import { SectionHead } from '@/components/v3/PrintMarks';
import { FeaturedLeadCard } from './FeaturedLeadCard';
import { READINGS_ANCHOR } from './HomeHeroBanner';

interface FeaturedArticlesSectionProps {
  issueId: string;
  issueNumber: number;
  issueArticleCount: number;
  articles: Article[];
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
        <div className="v3-second__meta">
          <V2CategoryChip category={article.category} />
          <span>{article.published_at}</span>
        </div>
      </div>
      <h3>
        <Link href={href}>{article.title}</Link>
      </h3>
      <p>{article.introduction}</p>
      <div className="v3-second__foot">
        <div className="v3-miniflow">
          {flow.steps.map((step, stepIndex) => (
            <b key={`${step}-${stepIndex}`}>
              {flow.linked && stepIndex > 0 ? <i aria-hidden="true">→</i> : null}
              <span>{step}</span>
            </b>
          ))}
        </div>
        <Link href={href} className="v3-second__go" aria-label={`阅读：${article.title}`}>
          ↗
        </Link>
      </div>
    </article>
  );
}

export function FeaturedArticlesSection({
  issueId,
  issueNumber,
  issueArticleCount,
  articles,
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
            第 {issueNumber} 期 · 全部 {issueArticleCount} 篇 →
          </Link>
        }
      />
      <div className={`v2-featured-grid v3-spread${rest.length === 0 ? ' v3-spread--solo' : ''}`}>
        <FeaturedLeadCard article={lead} issueId={issueId} issueNumber={issueNumber} />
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
