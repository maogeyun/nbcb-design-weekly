'use client';

import Link from 'next/link';
import type { Article } from '@/types';
import { buildAppHref } from '@/lib/app-link';
import { CATEGORY_LABELS } from '@/lib/constants';
import { estimateReadingMinutes, resolveInfographic, resolveKeyPoints } from '@/lib/v2-content';
import { V2CategoryChip } from '@/components/v2/V2CategoryChip';
import { FeaturedMicroPreview } from './FeaturedMicroPreview';
import { ArrowUpRight } from '@/components/v3/V3Arrows';

interface FeaturedLeadCardProps {
  article: Article;
  issueId: string;
  issueNumber: number;
  special?: boolean;
}

export function FeaturedLeadCard({ article, issueId, issueNumber, special }: FeaturedLeadCardProps) {
  const href = buildAppHref(`/article/${article.id}`, { from: 'home', issueId, issueNumber });
  const minutes = estimateReadingMinutes(article.introduction);

  return (
    <article className="v2-featured-lead v2-article-card--lead v3-lead" data-featured-lead="true">
      <div className="v3-kicker">
        <span className="v2-featured-lead__badge v3-lead__badge">主推 01</span>
        <span className="v3-only-desk v3-kicker__more">
          <V2CategoryChip category={article.category} />
          <span>
            {article.source_name} · {article.published_at} · 预计阅读 {minutes} 分钟
          </span>
        </span>
        <span className="v3-only-mob">
          {CATEGORY_LABELS[article.category]} · {minutes} 分钟阅读
        </span>
      </div>
      <h3 className="v3-lead__title">
        <Link href={href}>{article.title}</Link>
      </h3>
      <div className="v3-lead__summary">
        <p>{article.introduction}</p>
        <Link href={href} className="v3-read-link">
          阅读全文<ArrowUpRight />
        </Link>
      </div>
      <FeaturedMicroPreview
        infographic={resolveInfographic(article)}
        keyPoints={resolveKeyPoints(article)}
        articleId={article.id}
        issueNumber={issueNumber}
        special={special}
      />
    </article>
  );
}
