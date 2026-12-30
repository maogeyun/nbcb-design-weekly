'use client';

import Link from 'next/link';
import type { Article } from '@/types';
import { buildAppHref } from '@/lib/app-link';
import { formatReadingTimeLabel, resolveInfographic, resolveKeyPoints } from '@/lib/v2-content';
import { V2CategoryChip } from '@/components/v2/V2CategoryChip';
import { FeaturedMicroPreview } from './FeaturedMicroPreview';

interface FeaturedLeadCardProps {
  article: Article;
  issueId: string;
  issueNumber: number;
}

export function FeaturedLeadCard({ article, issueId, issueNumber }: FeaturedLeadCardProps) {
  const href = buildAppHref(`/article/${article.id}`, { from: 'home', issueId, issueNumber });

  return (
    <article className="v2-featured-lead v2-article-card--lead v3-lead" data-featured-lead="true">
      <div className="v3-kicker">
        <span className="v2-featured-lead__badge v3-lead__badge">主推 01</span>
        <V2CategoryChip category={article.category} />
        <span>{article.source_name}</span>
        <span aria-hidden="true">/</span>
        <span>{article.published_at}</span>
        <span aria-hidden="true">/</span>
        <span>{formatReadingTimeLabel(article.introduction)}</span>
      </div>
      <h3 className="v3-lead__title">
        <Link href={href}>{article.title}</Link>
      </h3>
      <div className="v3-lead__summary">
        <p>{article.introduction}</p>
        <Link href={href} className="v3-read-link">
          阅读全文 ↗
        </Link>
      </div>
      <FeaturedMicroPreview
        infographic={resolveInfographic(article)}
        keyPoints={resolveKeyPoints(article)}
        articleId={article.id}
        issueNumber={issueNumber}
      />
    </article>
  );
}
