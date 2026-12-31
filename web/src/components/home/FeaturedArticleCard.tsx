'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import Link from 'next/link';
import type { Article } from '@/types';
import { formatReadingTimeLabel } from '@/lib/v2-content';
import { pad2 } from '@/lib/v3-editorial';
import { V2CategoryChip } from '@/components/v2/V2CategoryChip';
import { ArrowUpRight } from '@/components/v3/V3Arrows';

interface FeaturedArticleCardProps {
  article: Article;
  href: string;
  index?: number;
  featuredMark?: boolean;
}

/** 紧凑印刷目录条。 */
export function FeaturedArticleCard({
  article,
  href,
  index,
  featuredMark = false,
}: FeaturedArticleCardProps) {
  const i18n = useI18n();
  const { t } = i18n;
  return (
    <Link href={href} className="v2-article-card v3-entry">
      {index != null ? <span className="v3-entry__num">{pad2(index)}</span> : null}
      <div className="v3-entry__body">
        <div className="v2-article-card__meta v3-entry__meta">
          <V2CategoryChip category={article.category} />
          {featuredMark ? <span className="v2-chip v2-chip--neutral">{t('重点精读')}</span> : null}
          <span>
            {article.source_name} · {i18n.date(article.published_at)} · {formatReadingTimeLabel(article.introduction, i18n.locale)}
          </span>
        </div>
        <h3>{article.title}</h3>
        <p>{article.introduction}</p>
      </div>
      <span className="v3-entry__go" aria-hidden="true">
        <ArrowUpRight />
      </span>
    </Link>
  );
}
