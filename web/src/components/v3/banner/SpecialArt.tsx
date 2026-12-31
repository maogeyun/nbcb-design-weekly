import { OCTOPUS_PATH } from '@/components/v3/octopus-path';
import { BRAND_COLORS as C, PolarRings, gridPath } from './BrandVectors';

/** 2027 特刊的孔版图形，首页 Banner 与详情页刊头共用。 */

const round = (value: number) => Math.round(value * 100) / 100;

export function crossPath(x: number, y: number, arm: number) {
  return `M${x} ${y - arm}V${y + arm}M${x - arm} ${y}H${x + arm}`;
}

/** 深钴蓝斜向套印。 */
export function Overprint({ d }: { d: string }) {
  return <path data-part="overprint" d={d} fill={C.deep} fillOpacity="0.21" />;
}

export function RisoGrid({ width, height }: { width: number; height: number }) {
  return <path d={gridPath(width, height, 24)} stroke={C.white} strokeOpacity="0.08" strokeWidth="0.75" />;
}

export interface HalftoneSpec {
  x: number;
  y: number;
  cols: number;
  rows: number;
  dx: number;
  dy: number;
  r: number;
  grow: number;
}

/** 向右逐渐变大的网点。 */
export function Halftone({ x, y, cols, rows, dx, dy, r, grow }: HalftoneSpec) {
  let d = '';
  for (let col = 0; col < cols; col += 1) {
    const radius = round(r + grow * col);
    const size = round(radius * 2);
    for (let row = 0; row < rows; row += 1) {
      d += `M${round(x + col * dx - radius)} ${y + row * dy}a${radius} ${radius} 0 1 0 ${size} 0a${radius} ${radius} 0 1 0 -${size} 0`;
    }
  }
  return <path data-part="halftone" d={d} fill={C.deep} fillOpacity="0.55" />;
}

export function CropMarks({ width, height, inset }: { width: number; height: number; inset: number }) {
  const d = [
    [inset, inset],
    [width - inset, inset],
    [inset, height - inset],
    [width - inset, height - inset],
  ]
    .map(([x, y]) => crossPath(x, y, 4))
    .join('');
  return <path d={d} stroke={C.white} strokeOpacity="0.45" />;
}

/** 同心准星：外圈实线、内圈虚线，四向刻线跨在外圈上。 */
export function TargetRings({
  cx,
  cy,
  outer,
  inner,
  out = 6,
  inward = 6,
}: {
  cx: number;
  cy: number;
  outer: number;
  inner: number;
  out?: number;
  inward?: number;
}) {
  const far = outer + out;
  const near = outer - inward;
  return (
    <g>
      <PolarRings
        cx={cx}
        cy={cy}
        rings={[
          { r: outer, opacity: 0.22 },
          { r: inner, opacity: 0.32, dash: '3 3' },
        ]}
      />
      <path
        d={`M${cx} ${cy - far}V${cy - near}M${cx} ${cy + near}V${cy + far}M${cx - far} ${cy}H${cx - near}M${cx + near} ${cy}H${cx + far}`}
        stroke={C.white}
        strokeOpacity="0.5"
      />
    </g>
  );
}

/** 四角星芒。 */
export function Sparkle({ x, y, r, opacity }: { x: number; y: number; r: number; opacity?: number }) {
  const k = round(r * 0.28);
  const d = `M${x} ${y - r}L${x + k} ${y - k}L${x + r} ${y}L${x + k} ${y + k}L${x} ${y + r}L${x - k} ${y + k}L${x - r} ${y}L${x - k} ${y - k}Z`;
  return <path data-part="sparkle" d={d} fill={C.white} fillOpacity={opacity} />;
}

/** 套准靶标。 */
export function RegisterTarget({ x, y }: { x: number; y: number }) {
  return (
    <g data-part="register" stroke={C.white} strokeOpacity="0.8">
      <circle cx={x} cy={y} r="4.5" />
      <path d={crossPath(x, y, 7)} />
    </g>
  );
}

/** 原版白线章鱼，路径取自 /brand/moyu-weekly-icon.svg，完整放进给定的框。 */
export function OriginalOctopus({
  x,
  y,
  width,
  height,
  color = C.white,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
}) {
  return (
    <svg x={x} y={y} width={width} height={height} viewBox="0 0 675.138 707.99" overflow="visible" data-part="octopus">
      <path d={OCTOPUS_PATH} fill={color} />
    </svg>
  );
}
