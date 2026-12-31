import type { ReactNode } from 'react';
import Link from 'next/link';
import { cardItemsFitOneRow, type ResolvedBannerCard, type SpecialChapter } from '@/lib/banner-core.mjs';
import { CardCrosshairs } from './BrandVectors';

export function BannerCard({
  label,
  variant,
  children,
}: {
  label: string;
  variant: 'summary' | 'grid' | 'themes';
  children: ReactNode;
}) {
  return (
    <aside className={`mb-card mb-card--${variant}`} aria-label={label}>
      <CardCrosshairs />
      {children}
    </aside>
  );
}

function CardLink({ href, className, children }: { href?: string; className: string; children: ReactNode }) {
  return href ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <span className={className}>{children}</span>
  );
}

/** 三行摘要白卡。不传 href 时只作预览。 */
export function BannerSummaryCard({
  card,
  chapters,
  href,
  fallbackTitle,
}: {
  card: ResolvedBannerCard;
  chapters: SpecialChapter[];
  href?: string;
  fallbackTitle: string;
}) {
  const items = card.items.map((label) => {
    const chapter = chapters.find((item) => item.label === label);
    return { label, href: href && chapter ? `${href}#${chapter.anchor}` : undefined };
  });
  const oneRow = cardItemsFitOneRow(items.map((item) => item.label));
  return (
    <BannerCard label="本期阅读主线" variant={oneRow ? 'summary' : 'grid'}>
      <h2 className="mb-card__kicker">{card.kicker}</h2>
      <CardLink href={href} className="mb-card__title">
        {card.title || fallbackTitle}
      </CardLink>
      {items.length > 0 ? (
        <ul className="mb-card__items">
          {items.map((item, index) => (
            <li key={`${item.label}-${index}`}>
              <CardLink href={item.href} className="mb-card__item">
                {item.label}
              </CardLink>
            </li>
          ))}
        </ul>
      ) : null}
    </BannerCard>
  );
}
