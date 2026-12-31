import type { ReactNode } from 'react';
import type { BannerTemplate } from '@/types';
import type { ResolvedBanner } from '@/lib/banner-core.mjs';
import { BRAND_COLORS as C, BannerStamp, DotColumn, LOGO_COLORS, OctopusGlyph, PolarRings, gridPath } from './BrandVectors';
import { BannerMotifLayer, type BannerLayout } from './BannerMotifs';

const CANVAS: Record<BannerLayout, { w: number; h: number; rule: number }> = {
  pc: { w: 480, h: 360, rule: 44 },
  mobile: { w: 358, h: 220, rule: 36 },
};

const PC_LOGO: Record<BannerTemplate, [number, number, number]> = {
  regular: [272, 184, 192],
  'special-2027': [274, 178, 186],
  'topic-ai': [274, 180, 188],
  'topic-system': [274, 180, 188],
};

const AI_DOT_OPACITY = Array.from({ length: 22 }, (_, col) => Math.round(8 + (22 * col) / 21) / 100);

function Backdrop({ template, layout }: { template: BannerTemplate; layout: BannerLayout }) {
  const { w, h, rule } = CANVAS[layout];
  const pc = layout === 'pc';
  const top = `M0 ${rule}H${w}`;
  switch (template) {
    case 'regular':
      return pc ? (
        <g stroke={C.white}>
          <path d={gridPath(w, h, 30, 0, (v) => v % 90 !== 0)} strokeOpacity="0.11" />
          <path d={gridPath(w, h, 90)} strokeOpacity="0.24" />
          <path d={top} strokeOpacity="0.28" />
        </g>
      ) : (
        <g stroke={C.white}>
          <path d={gridPath(w, h, 26)} strokeOpacity="0.14" />
          <path d={top} strokeOpacity="0.28" />
        </g>
      );
    case 'special-2027':
      return pc ? (
        <>
          <rect data-part="split" x="244" width="236" height="360" fill={C.blue} />
          <path d={top} stroke={C.white} strokeOpacity="0.22" />
          <PolarRings
            cx={362}
            cy={154}
            rings={[
              { r: 52, opacity: 0.28 },
              { r: 84, opacity: 0.45, dash: '3 3' },
              { r: 118, opacity: 0.18 },
            ]}
          />
          <path d="M244 154H480M362 44V264" stroke={C.white} strokeOpacity="0.18" />
        </>
      ) : (
        <>
          <rect data-part="split" x="188" width="170" height="220" fill={C.blue} />
          <path d={top} stroke={C.white} strokeOpacity="0.22" />
          <PolarRings
            cx={274}
            cy={118}
            rings={[
              { r: 40, opacity: 0.28 },
              { r: 64, opacity: 0.45, dash: '3 3' },
            ]}
          />
        </>
      );
    case 'topic-ai':
      return (
        <>
          {pc
            ? AI_DOT_OPACITY.map((opacity, col) => (
                <DotColumn key={col} x={16 + col * 21} y={54} rows={15} gap={20} size={2.8} opacity={opacity} />
              ))
            : Array.from({ length: 17 }, (_, col) => (
                <DotColumn key={col} x={14 + col * 20} y={46} rows={9} gap={19} size={2.4} opacity={0.18} />
              ))}
          <path d={top} stroke={C.tint} strokeOpacity="0.28" />
        </>
      );
    case 'topic-system':
      return (
        <g stroke={C.deep}>
          {pc ? <path d={gridPath(w, h, 48, 44)} strokeOpacity="0.14" /> : null}
          <path d={top} strokeOpacity="0.35" />
        </g>
      );
    default: {
      const unknown: never = template;
      return unknown;
    }
  }
}

function BannerCanvas({ banner, layout }: { banner: ResolvedBanner; layout: BannerLayout }) {
  const { w, h } = CANVAS[layout];
  const { template } = banner;
  const pc = layout === 'pc';
  const [lx, ly, lw, lh] = pc ? [PC_LOGO[template][0], 58, ...PC_LOGO[template].slice(1)] : [206, 48, 134, 140];
  return (
    <div className={`mb-canvas mb-canvas--${layout}`} aria-hidden="true">
      <svg className="mb-art" width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" focusable="false">
        <Backdrop template={template} layout={layout} />
        <BannerMotifLayer banner={banner} layout={layout} />
        <OctopusGlyph x={lx} y={ly} width={lw} height={lh} color={LOGO_COLORS[banner.logo]} />
      </svg>
      <BannerStamp
        className="mb-head"
        variant={template}
        stamp={banner.stamp}
        label={pc ? banner.header : banner.mobileHeader}
      />
      {pc && banner.secondary ? <span className="mb-second">{banner.secondary}</span> : null}
      {banner.title ? <span className="mb-title">{banner.title}</span> : null}
      {pc && banner.subtitle ? <span className="mb-sub">{banner.subtitle}</span> : null}
      {pc && template === 'topic-system' && banner.motif === 'system_token_ruler' ? (
        <>
          <span className="mb-ruler mb-ruler--a">{banner.rulerLabels[0]}</span>
          <span className="mb-ruler mb-ruler--b">{banner.rulerLabels[1]}</span>
        </>
      ) : null}
    </div>
  );
}

/**
 * 首页 Banner。两套构图按 1024px 断点切换，layout 可固定其中一套（后台预览）。
 * children 是叠放的白卡，位于 role="img" 之外，保持可读、可聚焦。
 */
export function IssueBanner({
  banner,
  layout,
  children,
}: {
  banner: ResolvedBanner;
  layout?: BannerLayout;
  children?: ReactNode;
}) {
  const mode = layout ? ` mb-stage--only-${layout}` : '';
  return (
    <div className={`mb-stage mb-stage--${banner.template}${mode}`} data-banner-template={banner.template}>
      <div className="mb-banner" role="img" aria-label={banner.alt}>
        {layout !== 'mobile' ? <BannerCanvas banner={banner} layout="pc" /> : null}
        {layout !== 'pc' ? <BannerCanvas banner={banner} layout="mobile" /> : null}
      </div>
      {children}
    </div>
  );
}
