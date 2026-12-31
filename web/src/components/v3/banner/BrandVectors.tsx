import type { ReactNode } from 'react';
import type { BannerLogo, BannerTemplate } from '@/types';
import { BRAND_OCTOPUS_PATH } from './brand-octopus-path';

/**
 * V3 品牌矢量组件，对应 Figma 品牌素材库。
 * 原稿 SVG 同时保存在 public/brand/。
 */

export const BRAND_COLORS = {
  ink: '#14171F',
  blue: '#3276F9',
  deep: '#1A47B8',
  tint: '#E1EAFC',
  wash: '#D5DFF5',
  white: '#FFFFFF',
  paper: '#FAF9F6',
  rule: '#C7C9CC',
  violet: '#6D28D9',
  violetTint: '#EDE9FE',
} as const;

const C = BRAND_COLORS;

export const LOGO_COLORS: Record<BannerLogo, string> = {
  octopus_white: C.white,
  octopus_cobalt: C.blue,
  octopus_ink: C.ink,
};

interface VectorProps {
  className?: string;
}

function Vector({
  width,
  height,
  className,
  children,
}: VectorProps & { width: number; height: number; children: ReactNode }) {
  return (
    <svg
      className={className}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** 放进其他 SVG 画布的章鱼，保持 96:100 比例。 */
export function OctopusGlyph({
  x,
  y,
  width,
  height,
  color,
  opacity,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  opacity?: number;
}) {
  return (
    <svg x={x} y={y} width={width} height={height} viewBox="0 0 96 100" data-part="octopus">
      <path d={BRAND_OCTOPUS_PATH} fill={color} fillOpacity={opacity} />
    </svg>
  );
}

export function BrandOctopus({
  logo = 'octopus_white',
  className,
}: VectorProps & { logo?: BannerLogo }) {
  return (
    <Vector width={96} height={100} className={className}>
      <path d={BRAND_OCTOPUS_PATH} fill={LOGO_COLORS[logo]} />
    </Vector>
  );
}

export function BrandAppIcon({ className }: VectorProps) {
  return (
    <Vector width={88} height={88} className={className}>
      <rect x="0.5" y="0.5" width="87" height="87" fill={C.blue} stroke={C.ink} />
      <OctopusGlyph x={15} y={14} width={58} height={61} color={C.white} />
    </Vector>
  );
}

/** 仅作背景装饰，不能代替完整主标识。 */
export function BrandWatermark({ className }: VectorProps) {
  return (
    <Vector width={200} height={120} className={className}>
      <rect width="200" height="120" fill={C.blue} />
      <OctopusGlyph x={64} y={-18} width={184} height={193} color={C.white} opacity={0.24} />
    </Vector>
  );
}

export function gridPath(width: number, height: number, step: number, top = 0, keep: (at: number) => boolean = () => true) {
  let d = '';
  for (let x = step; x < width; x += step) if (keep(x)) d += `M${x} ${top}V${height}`;
  for (let y = top || step; y < height; y += step) if (keep(y)) d += `M0 ${y}H${width}`;
  return d;
}

export function BlueprintGrid({ className }: VectorProps) {
  return (
    <Vector width={200} height={120} className={className}>
      <g stroke={C.white}>
        <path d={gridPath(200, 120, 20)} strokeOpacity="0.16" />
        <path d="M80 0V120M160 0V120M0 60H200" strokeOpacity="0.35" />
        <rect x="0.5" y="0.5" width="199" height="119" strokeOpacity="0.3" />
      </g>
    </Vector>
  );
}

export interface PolarRing {
  r: number;
  opacity: number;
  color?: string;
  dash?: string;
}

export function PolarRings({ cx, cy, rings }: { cx: number; cy: number; rings: PolarRing[] }) {
  return (
    <g data-part="polar">
      {rings.map((ring) => (
        <circle
          key={ring.r}
          cx={cx}
          cy={cy}
          r={ring.r}
          stroke={ring.color ?? C.white}
          strokeOpacity={ring.opacity}
          strokeDasharray={ring.dash}
        />
      ))}
    </g>
  );
}

export function PolarCompass({ className }: VectorProps) {
  return (
    <Vector width={200} height={120} className={className}>
      <PolarRings
        cx={100}
        cy={60}
        rings={[
          { r: 22, opacity: 0.28 },
          { r: 42, opacity: 0.85, color: C.blue, dash: '3 3' },
          { r: 64, opacity: 0.22 },
          { r: 88, opacity: 0.14 },
        ]}
      />
      <path d="M0 60H200M100 0V120" stroke={C.white} strokeOpacity="0.25" />
      <path d="M40 0L160 120M160 0L40 120" stroke={C.white} strokeOpacity="0.12" />
      <circle cx="100" cy="60" r="3" fill={C.blue} />
    </Vector>
  );
}

const round = (value: number) => Math.round(value * 100) / 100;

/** 一列圆点合并为一条路径。 */
export function DotColumn({
  x,
  y,
  rows,
  gap,
  size,
  opacity,
}: {
  x: number;
  y: number;
  rows: number;
  gap: number;
  size: number;
  opacity: number;
}) {
  const r = round(size / 2);
  const dot = `a${r} ${r} 0 1 0 ${size} 0a${r} ${r} 0 1 0 -${size} 0`;
  let d = '';
  for (let row = 0; row < rows; row += 1) d += `M${round(x - r)} ${round(y + row * gap)}${dot}`;
  return <path d={d} fill={C.tint} fillOpacity={opacity} />;
}

export function DotMatrix({ className }: VectorProps) {
  return (
    <Vector width={200} height={120} className={className}>
      {Array.from({ length: 12 }, (_, col) => (
        <DotColumn
          key={col}
          x={12 + col * 16}
          y={12}
          rows={7}
          gap={16}
          size={col < 8 ? 3.2 : 4.4}
          opacity={Math.round(18 + col * 5) / 100}
        />
      ))}
    </Vector>
  );
}

export function CropCrosshair({ className }: VectorProps) {
  return (
    <Vector width={200} height={120} className={className}>
      <path
        d="M12 7V17M7 12H17M188 7V17M183 12H193M12 103V113M7 108H17M188 103V113M183 108H193"
        stroke={C.ink}
        strokeWidth="1.2"
      />
      <rect x="24" y="24" width="152" height="72" stroke={C.rule} strokeDasharray="3 3" />
    </Vector>
  );
}

const REGISTRATION_SWATCHES = [C.ink, C.deep, C.blue, C.tint];

/** 套色靶标与色票。tone="light" 用于深色底。 */
export function RegistrationBadge({
  className,
  tone = 'ink',
  ruler = true,
}: VectorProps & { tone?: 'ink' | 'light'; ruler?: boolean }) {
  const line = tone === 'light' ? C.white : C.ink;
  return (
    <svg
      className={className}
      width={ruler ? 200 : 154}
      height={ruler ? 120 : 44}
      viewBox={ruler ? '0 0 200 120' : '16 24 154 44'}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="38" cy="46" r="14" stroke={line} strokeWidth="1.2" />
      <circle cx="38" cy="46" r="6" stroke={C.blue} strokeWidth="1.2" />
      <path d="M18 46H58M38 26V66" stroke={line} />
      {REGISTRATION_SWATCHES.map((color, index) => (
        <rect
          key={color}
          x={74 + index * 24}
          y="34"
          width="22"
          height="22"
          fill={color}
          stroke={index === 3 ? C.deep : tone === 'light' && index === 0 ? C.white : undefined}
          strokeOpacity={index === 0 ? 0.45 : undefined}
        />
      ))}
      {ruler ? (
        <path
          d="M20 86H180M20 78V86M40 82V86M60 78V86M80 82V86M100 76V86M120 82V86M140 78V86M160 82V86M180 78V86"
          stroke={line}
        />
      ) : null}
    </svg>
  );
}

/** 白卡四角十字，父元素需为定位元素。默认 8×8，fine 为 6×6 浅灰。 */
export function CardCrosshairs({ fine = false }: { fine?: boolean }) {
  const size = fine ? 6 : 8;
  const mid = size / 2;
  return (
    <span className={`mb-cross${fine ? ' mb-cross--fine' : ''}`} aria-hidden="true">
      {['tl', 'tr', 'bl', 'br'].map((corner) => (
        <svg key={corner} className={`mb-cross--${corner}`} width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none">
          <path
            d={`M${mid} 0V${size}M0 ${mid}H${size}`}
            stroke={fine ? '#A9AEB6' : C.ink}
            strokeOpacity={fine ? undefined : '0.45'}
          />
        </svg>
      ))}
    </span>
  );
}

export type StampVariant = BannerTemplate | 'special-paper';

/** 期次印章：方章 + 等宽标签。 */
export function BannerStamp({
  variant,
  stamp,
  label,
  className,
}: VectorProps & { variant: StampVariant; stamp?: string; label: string }) {
  return (
    <span className={`mb-stamp mb-stamp--${variant}${className ? ` ${className}` : ''}`}>
      {stamp ? <b className="mb-stamp__mark">{stamp}</b> : null}
      <span className="mb-stamp__label">{label}</span>
    </span>
  );
}
