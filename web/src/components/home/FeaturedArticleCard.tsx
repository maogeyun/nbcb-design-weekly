'use client';

import Link from 'next/link';
import type { Article } from '@/types';
import { buildAppHref } from '@/lib/app-link';
import { formatReadingTimeLabel, resolveKeyPoints } from '@/lib/v2-content';
import { V2CategoryChip } from '@/components/v2/V2CategoryChip';
import { IconArrowRight } from '@/components/v2/PublicIcons';

export const FEATURED_ARTICLE_CARD_HEIGHT = 220;

interface FeaturedArticleCardProps {
  article: Article;
  issueId: string;
  issueNumber: number;
  lead?: boolean;
  featuredMark?: boolean;
}

export function FeaturedArticleCard({
  article,
  issueId,
  issueNumber,
  lead = false,
  featuredMark = false,
}: FeaturedArticleCardProps) {
  const keyPoints = lead ? resolveKeyPoints(article) : [];
  return (
    <Link
      href={buildAppHref(`/article/${article.id}`, {
        from: 'home',
        issueId,
        issueNumber,
      })}
      className={`v2-article-card ${lead ? 'v2-glass-1 v2-article-card--lead' : 'v2-glass-2'}`}
    >
      <div className="v2-article-card__meta">
        <span className="v2-article-card__meta-main">
          <V2CategoryChip category={article.category} />
          {featuredMark ? <span className="v2-chip v2-chip--neutral">重点精读</span> : null}
        </span>
        <span>
          {article.source_name} · {article.published_at}
        </span>
      </div>
      <h3>{article.title}</h3>
      <p>{article.introduction}</p>
      {keyPoints.length > 0 ? (
        <ul className="v2-article-card__points">
          {keyPoints.map((point) => (
            <li key={point.title}>{point.title}</li>
          ))}
        </ul>
      ) : null}
      <div className="v2-article-card__foot">
        <span>{formatReadingTimeLabel(article.introduction)}</span>
        <span className="v2-link-more">
          查看导读
          <IconArrowRight size={14} />
        </span>
      </div>
    </Link>
  );
}
