import { useId } from 'react';
import { DEFAULT_SPINE_BADGE, spineBadgeCode, type SpineBadgeVariant } from '@/lib/spine-badge';
import { SPINE_BADGE_ART, SPINE_OCTOPUS_PATH, type SpineBadgeGroup, type SpineBadgeShape } from './spine-badge-art';

/**
 * 蓝脊圆形章鱼徽章。单色内联 SVG，前景取 currentColor，
 * 镂空遮挡色取 --spine-badge-cutout。微动效见 pc-public-v3.css 的 .v3-spine-badge。
 */
const CUTOUT = 'var(--spine-badge-cutout, #3276F9)';

function Shape({ shape }: { shape: SpineBadgeShape }) {
  return (
    <path
      d={shape.d}
      fill={shape.fill === true ? 'currentColor' : undefined}
      style={shape.fill === 'cutout' ? { fill: CUTOUT } : undefined}
      stroke={shape.stroke ? 'currentColor' : undefined}
      strokeWidth={shape.stroke}
      strokeLinecap={shape.round ? 'round' : undefined}
      strokeLinejoin={shape.join ? 'round' : undefined}
      strokeOpacity={shape.strokeOpacity}
      pathLength={shape.dash === 100 ? 100 : undefined}
      data-dash={shape.dash}
      opacity={shape.motionOnly ? 0 : undefined}
    />
  );
}

function Part({ part, groups }: { part: 'ring' | 'accent'; groups: SpineBadgeGroup[] }) {
  return (
    <g data-part={part}>
      {groups.map((group, index) => (
        <g
          key={group.motion ?? index}
          data-motion={group.motion}
          style={group.origin ? { transformOrigin: group.origin } : undefined}
        >
          {group.shapes.map((shape) => (
            <Shape key={shape.d} shape={shape} />
          ))}
        </g>
      ))}
    </g>
  );
}

export function SpineBadge({
  variant = DEFAULT_SPINE_BADGE,
  size = 36,
  playing = false,
  className,
}: {
  variant?: SpineBadgeVariant;
  size?: number;
  /** 为 true 时播放一次该款专属微动效。 */
  playing?: boolean;
  className?: string;
}) {
  // 同一页面会同时渲染多枚徽章，裁切 ID 必须唯一。
  const clipId = `spine-badge-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const art = SPINE_BADGE_ART[variant];
  const [x, y, width, height] = art.clip;

  return (
    <svg
      className={`v3-spine-badge${className ? ` ${className}` : ''}`}
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      focusable="false"
      data-badge={variant}
      data-code={spineBadgeCode(variant)}
      data-playing={playing ? 'true' : undefined}
    >
      <defs>
        <clipPath id={clipId}>
          <rect width={width} height={height} fill="currentColor" transform={`translate(${x} ${y})`} />
        </clipPath>
      </defs>
      <Part part="ring" groups={art.ring} />
      {/* 变换放在外层，裁切框随章鱼一起移动。 */}
      <g data-part="octopus">
        <g clipPath={`url(#${clipId})`}>
          <path d={SPINE_OCTOPUS_PATH} transform={art.octopusTransform} fill="currentColor" />
        </g>
      </g>
      <Part part="accent" groups={art.accent} />
    </svg>
  );
}
