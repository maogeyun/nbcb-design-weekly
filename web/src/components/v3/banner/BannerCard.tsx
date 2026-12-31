'use client';

import { localizeIndexItem } from '@/lib/i18n/banner';
import { useI18n } from '@/components/providers/I18nProvider';
import type { ReactNode } from 'react';
import type { BannerTemplate } from '@/types';
import Link from 'next/link';
import { cardItemsFitOneRow, type ResolvedBannerCard, type SpecialChapter } from '@/lib/banner-core.mjs';
import { CardCrosshairs } from './BrandVectors';

export function BannerCard({
  label,
  variant,
  children,
}: {
  label: string;
  variant: 'summary' | 'grid' | 'index' | 'themes';
  children: ReactNode;
}) {
  return (
    <aside className={`mb-card mb-card--${variant}`} aria-label={label}>
      <CardCrosshairs fine={variant === 'index'} />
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

/** 特刊章节导览：导览项按顺序对应详情页板块。 */
function BannerIndexCard({ card, chapters, href }: { card: ResolvedBannerCard; chapters: SpecialChapter[]; href?: string }) {
  const { t, locale } = useI18n();
  const linked = href && chapters.length === card.items.length;
  return (
    <BannerCard label={t('特刊阅读主线')} variant="index">
      <div className="mb-index__head">
        <h2 className="mb-index__kicker">{card.kicker}</h2>
        {card.count ? <span className="mb-index__count">{card.count}</span> : null}
      </div>
      <ul className="mb-index__items">
        {card.items.map((label, index) => {
          const { numeral, name, note } = localizeIndexItem(label, index, locale);
          return (
            <li key={`${label}-${index}`}>
              <CardLink href={linked ? `${href}#${chapters[index].anchor}` : undefined} className="mb-index__item">
                {numeral ? (
                  <>
                    <b className="mb-index__num">{numeral}</b>{' '}
                  </>
                ) : null}
                <span className="mb-index__text">
                  <strong className="mb-index__name">{name}</strong>
                  {note ? (
                    <>
                      {' '}
                      <span className="mb-index__note">· {note}</span>
                    </>
                  ) : null}
                </span>
              </CardLink>
            </li>
          );
        })}
      </ul>
    </BannerCard>
  );
}

/** 摘要白卡，特刊模板改用章节导览。不传 href 时只作预览。 */
export function BannerSummaryCard({
  template,
  card,
  chapters,
  href,
  fallbackTitle,
}: {
  template: BannerTemplate;
  card: ResolvedBannerCard;
  chapters: SpecialChapter[];
  href?: string;
  fallbackTitle: string;
}) {
  const { t } = useI18n();
  if (template === 'special-2027') return <BannerIndexCard card={card} chapters={chapters} href={href} />;
  const items = card.items.map((label) => {
    const chapter = chapters.find((item) => item.label === label);
    return { label, href: href && chapter ? `${href}#${chapter.anchor}` : undefined };
  });
  const oneRow = cardItemsFitOneRow(items.map((item) => item.label));
  return (
    <BannerCard label={t('本期阅读主线')} variant={oneRow ? 'summary' : 'grid'}>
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
