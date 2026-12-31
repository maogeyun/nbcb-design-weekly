'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import { SharePosterButton } from '@/components/share-poster/SharePosterButton';
import Link from 'next/link';
import type { Article, IssueHomePreview } from '@/types';
import { mapIssuePoster } from '@/lib/share-poster';
import { splitCoverSummaryParagraphs, truncateHomeSummary } from '@/lib/v2-content';
import { IssueCover } from './IssueCover';
import { ArrowDown, ArrowUpRight } from '@/components/v3/V3Arrows';

export const READINGS_ANCHOR = 'readings';

interface HomeHeroBannerProps {
  issue: IssueHomePreview;
  articles: Article[];
}

export function HomeHeroBanner({ issue, articles }: HomeHeroBannerProps) {
  const { t, locale } = useI18n();
  const raw = issue.cover_summary?.trim() ?? '';
  const first = splitCoverSummaryParagraphs(raw)[0] ?? '';
  const summary = first.length >= 60 ? first : truncateHomeSummary(raw);

  return (
    <IssueCover
      issue={issue}
      articles={articles}
      paragraphs={summary ? [summary] : []}
      linkContext={{ from: 'home' }}
      actions={
        <>
          <a href={`#${READINGS_ANCHOR}`} className="v2-btn v3-btn-ink v3-btn-cover">
            {t('阅读本期内容')}<ArrowDown />
          </a>
          <SharePosterButton
            variant="cover"
            buildModel={(shareUrl) => mapIssuePoster(issue, articles, locale, shareUrl)}
          />
          <Link href="/archive" className="v2-btn v3-btn-line v3-btn-cover">
            {t('浏览往期归档')}<ArrowUpRight />
          </Link>
        </>
      }
    />
  );
}
