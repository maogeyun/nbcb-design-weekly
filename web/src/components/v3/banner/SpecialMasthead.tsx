import type { MouseEvent } from 'react';
import type { ResolvedBanner, SpecialChapter } from '@/lib/banner-core.mjs';
import { ArrowDown } from '@/components/v3/V3Arrows';
import { BRAND_COLORS as C, BannerStamp, LOGO_COLORS, OctopusGlyph, PolarRings, RegistrationBadge } from './BrandVectors';
import { TimelineMotif } from './BannerMotifs';

/** 特刊详情页刊头的印章行。 */
export function MastheadStamp({ banner }: { banner: ResolvedBanner }) {
  return (
    <div className="mb-mast__stamp">
      <BannerStamp variant="special-2027" stamp={banner.stamp} label={banner.header} />
    </div>
  );
}

/** 年份与年度折线，排在导语之后的正常文档流里。 */
export function MastheadTrend({ banner }: { banner: ResolvedBanner }) {
  return (
    <div className="mb-mast__trend">
      <p className="mb-mast__year">
        <strong>{banner.title}</strong>
        <span>{banner.subtitle}</span>
      </p>
      {banner.motif === 'annual_timeline_2027' ? (
        <>
          <svg className="mb-mast__line" width="228" height="120" viewBox="18 110 228 120" fill="none" aria-hidden="true">
            <TimelineMotif layout="pc" timeline={banner.timeline} extendTo={244} />
          </svg>
          <svg className="mb-mast__line mb-mast__line--mob" width="164" height="88" viewBox="16 96 164 88" fill="none" aria-hidden="true">
            <TimelineMotif layout="mobile" timeline={banner.timeline} />
          </svg>
        </>
      ) : (
        <RegistrationBadge className="mb-mast__badge" tone="light" ruler={false} />
      )}
    </div>
  );
}

/** 钴蓝半幅：极坐标年轮与白色章鱼。 */
export function MastheadArt({ banner }: { banner: ResolvedBanner }) {
  return (
    <div className="mb-mast__art" aria-hidden="true">
      <svg width="360" height="240" viewBox="0 0 360 240" fill="none" preserveAspectRatio="xMidYMid meet">
        <g overflow="visible">
          <PolarRings
            cx={180}
            cy={122}
            rings={[
              { r: 60, opacity: 0.28 },
              { r: 96, opacity: 0.45, dash: '3 3' },
              { r: 134, opacity: 0.18 },
              { r: 176, opacity: 0.12 },
            ]}
          />
          <path d="M-400 122H760M180 -400V700" stroke={C.white} strokeOpacity="0.18" />
          <path d="M-120 -178L480 422M480 -178L-120 422" stroke={C.white} strokeOpacity="0.1" />
        </g>
        <OctopusGlyph x={96} y={34} width={168} height={175} color={LOGO_COLORS[banner.logo]} />
      </svg>
    </div>
  );
}

export function MastheadIndex({
  chapters,
  onJump,
}: {
  chapters: SpecialChapter[];
  onJump: (event: MouseEvent<HTMLAnchorElement>, chapter: SpecialChapter) => void;
}) {
  if (chapters.length === 0) return null;
  return (
    <nav className="mb-mast__index" aria-label="特刊目录">
      {chapters.map((chapter) => (
        <a key={chapter.anchor} href={`#${chapter.anchor}`} onClick={(event) => onJump(event, chapter)}>
          <span>{chapter.label}</span>
          <ArrowDown />
        </a>
      ))}
    </nav>
  );
}
