'use client';

import Link from 'next/link';
import type { Article } from '@/types';
import { buildAppHref } from '@/lib/app-link';
import { V2CategoryChip } from '@/components/v2/V2CategoryChip';

export const FEATURED_ARTICLE_CARD_HEIGHT = 220;

interface FeaturedArticleCardProps {
  article: Article;
  issueId: string;
  issueNumber: number;
  lead?: boolean;
}

export function FeaturedArticleCard({
  article,
  issueId,
  issueNumber,
  lead = false,
}: FeaturedArticleCardProps) {
  return (
    <Link
      href={buildAppHref(`/article/${article.id}`, {
        from: 'home',
        issueId,
        issueNumber,
      })}
      className={`v2-article-card ${lead ? 'v2-glass-3 v2-article-card--lead' : 'v2-glass-2'}`}
    >
      <div className="v2-article-card__meta">
        <V2CategoryChip category={article.category} />
        <span>
          {article.source_name} · {article.published_at}
        </span>
      </div>
      <h3>{article.title}</h3>
      <p>{article.introduction}</p>
      <div className="v2-article-card__foot">
        <span>{article.source_name}</span>
        <span className="v2-link-more">阅读全文 →</span>
      </div>
    </Link>
  );
}
