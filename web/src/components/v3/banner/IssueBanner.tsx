import type { ReactNode } from 'react';
import type { BannerTemplate } from '@/types';
import type { ResolvedBanner } from '@/lib/banner-core.mjs';
import { BRAND_COLORS as C, BannerStamp, DotColumn, LOGO_COLORS, OctopusGlyph, gridPath } from './BrandVectors';
import { BannerMotifLayer, type BannerLayout } from './BannerMotifs';
import { CropMarks, Halftone, OriginalOctopus, Overprint, RegisterTarget, RisoGrid, Sparkle, TargetRings } from './SpecialArt';

const CANVAS: Record<BannerLayout, { w: number; h: number; rule: number }> = {
  pc: { w: 480, h: 360, rule: 44 },
  mobile: { w: 358, h: 220, rule: 36 },
};

const PC_LOGO: Record<Exclude<BannerTemplate, 'special-2027'>, [number, number, number]> = {
  regular: [272, 184, 192],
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
          <Overprint d="M300 0H480V360H236Z" />
          <RisoGrid width={w} height={h} />
          <Halftone x={330} y={60} cols={7} rows={9} dx={22} dy={20} r={0.8} grow={0.28} />
          <CropMarks width={w} height={h} inset={12} />
          <path d="M20 48.5H460" stroke={C.white} strokeOpacity="0.2" />
          <TargetRings cx={368} cy={136} outer={68} inner={52} />
          <Sparkle x={438} y={66} r={7} />
          <RegisterTarget x={452} y={88} />
        </>
      ) : (
        <>
          <Overprint d="M236 0H358V220H190Z" />
          <RisoGrid width={w} height={h} />
          <Halftone x={262} y={52} cols={5} rows={7} dx={20} dy={22} r={0.7} grow={0.3} />
          <CropMarks width={w} height={h} inset={10} />
          <path d="M14 40.5H344" stroke={C.white} strokeOpacity="0.2" />
          <TargetRings cx={272} cy={124} outer={60} inner={54} inward={4} />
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

/** 年份右上的两颗星芒，标题过宽时让位。 */
function TitleSparkles({ title, layout }: { title: string; layout: BannerLayout }) {
  if ([...title].length > 4) return null;
  return layout === 'pc' ? (
    <>
      <Sparkle x={214} y={70} r={7} />
      <Sparkle x={232} y={84} r={4} opacity={0.85} />
    </>
  ) : (
    <>
      <Sparkle x={176} y={62} r={6} />
      <Sparkle x={190} y={76} r={3.5} opacity={0.85} />
    </>
  );
}

function BannerCanvas({ banner, layout }: { banner: ResolvedBanner; layout: BannerLayout }) {
  const { w, h } = CANVAS[layout];
  const { template } = banner;
  const pc = layout === 'pc';
  const special = template === 'special-2027';
  const color = LOGO_COLORS[banner.logo];
  const secondary = pc ? banner.secondary : banner.mobileSecondary;
  let logo: ReactNode;
  if (template === 'special-2027') {
    logo = pc ? (
      <OriginalOctopus x={313} y={78} width={111} height={116} color={color} />
    ) : (
      <OriginalOctopus x={226} y={76} width={92} height={96} color={color} />
    );
  } else {
    const [lx, ly, lw, lh] = pc ? [PC_LOGO[template][0], 58, ...PC_LOGO[template].slice(1)] : [206, 48, 134, 140];
    logo = <OctopusGlyph x={lx} y={ly} width={lw} height={lh} color={color} />;
  }
  return (
    <div className={`mb-canvas mb-canvas--${layout}`} aria-hidden="true">
      <svg className="mb-art" width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" focusable="false">
        <Backdrop template={template} layout={layout} />
        {special ? <TitleSparkles title={banner.title} layout={layout} /> : null}
        <BannerMotifLayer banner={banner} layout={layout} />
        {logo}
      </svg>
      <BannerStamp
        className="mb-head"
        variant={template}
        stamp={banner.stamp}
        label={pc ? banner.header : banner.mobileHeader}
      />
      {secondary ? <span className="mb-second">{secondary}</span> : null}
      {banner.title ? <span className="mb-title">{banner.title}</span> : null}
      {pc && !special && banner.subtitle ? <span className="mb-sub">{banner.subtitle}</span> : null}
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
