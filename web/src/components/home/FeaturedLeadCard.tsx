'use client';

import Link from 'next/link';
import type { Article } from '@/types';
import { buildAppHref } from '@/lib/app-link';
import {
  formatReadingTimeLabel,
  resolveFocusTags,
  resolveInfographic,
  resolveKeyPoints,
} from '@/lib/v2-content';
import { V2CategoryChip } from '@/components/v2/V2CategoryChip';
import { IconArrowRight } from '@/components/v2/PublicIcons';
import { FeaturedMicroPreview } from './FeaturedMicroPreview';

interface FeaturedLeadCardProps {
  article: Article;
  issueId: string;
  issueNumber: number;
}

export function FeaturedLeadCard({
  article,
  issueId,
  issueNumber,
}: FeaturedLeadCardProps) {
  const infographic = resolveInfographic(article);
  const keyPoints = resolveKeyPoints(article);
  const focusTags = resolveFocusTags(article).slice(0, 3);
  const hasPreview = Boolean(infographic) || keyPoints.length > 0;

  return (
    <Link
      href={buildAppHref(`/article/${article.id}`, {
        from: 'home',
        issueId,
        issueNumber,
      })}
      className={`v2-featured-lead${hasPreview ? '' : ' is-intro-relaxed'}`}
      data-featured-lead="true"
    >
      <div className="v2-featured-lead__top">
        <span className="v2-featured-lead__marks">
          <V2CategoryChip category={article.category} />
          <span className="v2-featured-lead__badge">本期首推</span>
        </span>
        <span className="v2-featured-lead__source">
          {article.source_name} · {article.published_at}
        </span>
      </div>
      <div className="v2-featured-lead__copy">
        <h3>{article.title}</h3>
        <p>{article.introduction}</p>
      </div>
      <FeaturedMicroPreview infographic={infographic} keyPoints={keyPoints} />
      <div className="v2-featured-lead__foot">
        {focusTags.length > 0 ? (
          <div className="v2-featured-lead__tags">
            {focusTags.map((tag) => (
              <span key={tag} className="v2-featured-lead__tag">
                {tag}
              </span>
            ))}
          </div>
        ) : null}
        <div className="v2-featured-lead__foot-row">
          <span>{formatReadingTimeLabel(article.introduction)}</span>
          <span className="v2-featured-lead__more">
            查看导读
            <IconArrowRight size={14} />
          </span>
        </div>
      </div>
    </Link>
  );
}
