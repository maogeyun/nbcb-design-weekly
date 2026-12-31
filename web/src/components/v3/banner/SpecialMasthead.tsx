'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import type { MouseEvent } from 'react';
import type { ResolvedBanner, SpecialChapter } from '@/lib/banner-core.mjs';
import { ArrowDown } from '@/components/v3/V3Arrows';
import { BannerStamp, LOGO_COLORS, RegistrationBadge } from './BrandVectors';
import { CursorRuler } from './BannerMotifs';
import { Halftone, OriginalOctopus, Overprint, RegisterTarget, RisoGrid, Sparkle, TargetRings } from './SpecialArt';

/** 特刊详情页刊头的印章行。 */
export function MastheadStamp({ banner }: { banner: ResolvedBanner }) {
  return (
    <div className="mb-mast__stamp">
      <BannerStamp variant="special-2027" stamp={banner.stamp} label={banner.header} />
      {banner.secondary ? <span className="mb-mast__second">{banner.secondary}</span> : null}
    </div>
  );
}

/** 年份与游标刻度，排在导语之后的正常文档流里。 */
export function MastheadTrend({ banner }: { banner: ResolvedBanner }) {
  return (
    <div className="mb-mast__trend">
      <p className="mb-mast__year">
        <strong>{banner.title}</strong>
        <span>{banner.subtitle}</span>
      </p>
      {banner.motif === 'annual_timeline_2027' ? (
        <>
          <svg className="mb-mast__line" width="340" height="40" viewBox="0 0 340 40" fill="none" aria-hidden="true">
            <CursorRuler spec={{ x: 10, y: 12, last: 258, end: 328, rise: 11, size: 11 }} timeline={banner.timeline} />
          </svg>
          <svg
            className="mb-mast__line mb-mast__line--mob"
            width="178"
            height="31"
            viewBox="10 163 178 31"
            fill="none"
            aria-hidden="true"
          >
            <CursorRuler spec={{ x: 16, y: 172, last: 146, end: 176, rise: 8 }} timeline={banner.timeline} />
          </svg>
        </>
      ) : (
        <RegistrationBadge className="mb-mast__badge" tone="light" ruler={false} />
      )}
    </div>
  );
}

/** 钴蓝栏：套印、网点铺满整栏，章鱼与准星留在 SPECIAL FACTS 上方。 */
export function MastheadArt({ banner }: { banner: ResolvedBanner }) {
  return (
    <>
      <div className="mb-mast__field" aria-hidden="true">
        <svg className="mb-mast__print" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
          <Overprint d="M46 0H100V100H14Z" />
        </svg>
        <svg className="mb-mast__grid" width="100%" height="100%" fill="none">
          <RisoGrid width={1200} height={1600} />
        </svg>
        <svg className="mb-mast__dots" width="170" height="420" viewBox="0 0 170 420" fill="none">
          <Halftone x={10} y={14} cols={7} rows={18} dx={24} dy={22} r={0.9} grow={0.32} />
        </svg>
      </div>
      <div className="mb-mast__art" aria-hidden="true">
        <svg width="340" height="250" viewBox="0 0 340 250" fill="none" preserveAspectRatio="xMidYMid meet">
          <g transform="translate(170 122) scale(1.4)">
            <TargetRings cx={0} cy={0} outer={68} inner={52} />
            <Sparkle x={70} y={-70} r={7} />
            <RegisterTarget x={84} y={-48} />
            <Sparkle x={-88} y={-52} r={4} opacity={0.85} />
            <OriginalOctopus x={-55} y={-58} width={111} height={116} color={LOGO_COLORS[banner.logo]} />
          </g>
        </svg>
      </div>
    </>
  );
}

export function MastheadIndex({
  chapters,
  onJump,
}: {
  chapters: SpecialChapter[];
  onJump: (event: MouseEvent<HTMLAnchorElement>, chapter: SpecialChapter) => void;
}) {
  const { t } = useI18n();
  if (chapters.length === 0) return null;
  return (
    <nav className="mb-mast__index" aria-label={t('特刊目录')}>
      {chapters.map((chapter) => (
        <a key={chapter.anchor} href={`#${chapter.anchor}`} onClick={(event) => onJump(event, chapter)}>
          <span>{chapter.label}</span>
          <ArrowDown />
        </a>
      ))}
    </nav>
  );
}
