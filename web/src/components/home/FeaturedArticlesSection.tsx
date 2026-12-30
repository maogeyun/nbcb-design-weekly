'use client';

import Link from 'next/link';
import type { Article } from '@/types';
import { buildAppHref } from '@/lib/app-link';
import { FeaturedArticleCard } from './FeaturedArticleCard';
import { FeaturedLeadCard } from './FeaturedLeadCard';

interface FeaturedArticlesSectionProps {
  issueId: string;
  issueNumber: number;
  issueArticleCount: number;
  articles: Article[];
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
    <section>
      <div className="v2-section-head" style={{ marginBottom: 16 }}>
        <h2 className="v2-section-title">本期重点精读</h2>
        <span className="v2-section-meta">
          第 {issueNumber} 期共收录 {issueArticleCount} 篇 · 优先推荐以下 {articles.length} 篇
        </span>
      </div>
      {rest.length === 0 ? (
        <FeaturedLeadCard
          article={lead}
          issueId={issueId}
          issueNumber={issueNumber}
        />
      ) : (
        <div className="v2-featured-grid">
          <FeaturedLeadCard
            article={lead}
            issueId={issueId}
            issueNumber={issueNumber}
          />
          <div className="v2-featured-stack" data-featured-stack="true">
            {rest.map((article) => (
              <FeaturedArticleCard
                key={article.id}
                article={article}
                issueId={issueId}
                issueNumber={issueNumber}
              />
            ))}
          </div>
        </div>
      )}
      <div style={{ marginTop: 12, textAlign: 'right' }}>
        <Link
          href={buildAppHref(`/weekly/${issueId}`, { from: 'home' })}
          className="v2-link-more"
          style={{ textDecoration: 'none', fontSize: 13 }}
        >
          查看本期全部 →
        </Link>
      </div>
    </section>
  );
}
