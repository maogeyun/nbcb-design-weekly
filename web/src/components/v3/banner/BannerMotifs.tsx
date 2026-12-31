import type { BannerHighlightPath, BannerMotif, BannerTemplate, BannerTimelinePoint } from '@/types';
import type { ResolvedBanner } from '@/lib/banner-core.mjs';
import { BRAND_COLORS as C } from './BrandVectors';

export type BannerLayout = 'pc' | 'mobile';
type Point = [number, number];
type Box = [x: number, y: number, w: number, h: number];

/** 主题图形在不同底色上的配色。 */
interface Palette {
  ground: string;
  line: string;
  accent: string;
  soft: string;
  node: string;
}

const PALETTES: Record<BannerTemplate, Palette> = {
  regular: { ground: C.blue, line: C.white, accent: C.white, soft: C.tint, node: C.deep },
  'special-2027': { ground: C.blue, line: C.white, accent: C.white, soft: C.tint, node: C.deep },
  'topic-ai': { ground: C.deep, line: C.white, accent: C.white, soft: C.tint, node: C.blue },
  'topic-system': { ground: C.tint, line: C.deep, accent: C.blue, soft: C.deep, node: C.blue },
};

const HOME: Record<BannerMotif, BannerTemplate> = {
  regular_wave_grid: 'regular',
  annual_timeline_2027: 'special-2027',
  ai_node_graph: 'topic-ai',
  system_token_ruler: 'topic-system',
};

/** 各图形在原母版中的范围。 */
const NATIVE_BOX: Record<BannerMotif, Record<BannerLayout, Box>> = {
  regular_wave_grid: { pc: [18, 100, 258, 114], mobile: [14, 92, 190, 74] },
  annual_timeline_2027: { pc: [16, 174, 210, 32], mobile: [10, 163, 178, 31] },
  ai_node_graph: { pc: [27, 85, 233, 126], mobile: [18, 90, 180, 44] },
  system_token_ruler: { pc: [20, 64, 236, 148], mobile: [16, 52, 174, 124] },
};

/** 换用其他图形时，宿主模板左侧可用的区域，避开标题文字。 */
const HOST_BOX: Record<BannerTemplate, Record<BannerLayout, Box>> = {
  regular: { pc: [22, 166, 236, 64], mobile: [16, 106, 176, 80] },
  'special-2027': { pc: [22, 164, 230, 50], mobile: [16, 138, 176, 62] },
  'topic-ai': { pc: [22, 64, 236, 160], mobile: [16, 52, 176, 132] },
  'topic-system': { pc: [22, 64, 236, 160], mobile: [16, 52, 176, 132] },
};

const round = (value: number) => Math.round(value * 100) / 100;
const toPath = (points: Point[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');

/* ---------- 常规期弧线 ---------- */

export function WaveMotif({ layout, palette = PALETTES.regular }: { layout: BannerLayout; palette?: Palette }) {
  if (layout === 'mobile') {
    return (
      <g>
        <path
          d="M14 166C68 166 84 96 144 96C174 96 188 122 204 136"
          stroke={palette.line}
          strokeOpacity="0.82"
          strokeWidth="1.4"
        />
        <circle cx="144" cy="96" r="3.5" fill={palette.line} />
      </g>
    );
  }
  return (
    <g>
      <path
        d="M18 214C86 214 102 104 176 104C226 104 242 152 276 176"
        stroke={palette.line}
        strokeOpacity="0.82"
        strokeWidth="1.5"
      />
      <path
        d="M18 192C92 192 114 124 188 124C228 124 248 158 276 184"
        stroke={palette.soft}
        strokeOpacity="0.45"
        strokeDasharray="4 3"
      />
      <circle cx="176" cy="104" r="4" fill={palette.line} />
      <circle cx="90" cy="186" r="3.5" fill={palette.ground} stroke={palette.line} strokeWidth="1.5" />
      <g stroke={palette.line} strokeOpacity="0.45">
        <circle cx="38" cy="118" r="10" />
        <path d="M24 118H52M38 104V132" />
      </g>
    </g>
  );
}

/* ---------- 游标刻度 ---------- */

export interface RulerSpec {
  x: number;
  y: number;
  /** 最后一个刻度的位置 */
  last: number;
  /** 右端 SP 游标的位置 */
  end: number;
  rise: number;
  size?: number;
}

const RULERS: Record<BannerLayout, RulerSpec> = {
  pc: { x: 22, y: 184, last: 163.67, end: 214, rise: 9 },
  mobile: { x: 16, y: 172, last: 146, end: 176, rise: 8 },
};

const labelWidth = (label: string, size: number) =>
  [...label].reduce((sum, char) => sum + size * (char.charCodeAt(0) > 0x2e80 ? 1 : 0.6), 0);

/** 等距刻度，右端以 SP 收尾。刻度过密时隔几个标一次。 */
export function CursorRuler({
  spec,
  timeline,
  line = C.white,
  chip = C.paper,
  chipText = C.deep,
}: {
  spec: RulerSpec;
  timeline: BannerTimelinePoint[];
  line?: string;
  chip?: string;
  chipText?: string;
}) {
  const { x, y, last, end, rise, size = 9 } = spec;
  const step = (last - x) / (timeline.length - 1);
  const widest = Math.max(...timeline.map((point) => labelWidth(point.label, size)));
  const every = Math.max(1, Math.ceil((widest + 4) / step));
  const ticks = timeline.map((point, index) => ({ label: point.label, at: round(x + step * index) }));
  const top = y + 6;
  return (
    <g data-part="timeline" data-points={ticks.length} className="mb-cursor">
      <path d={`M${x} ${y}H${end}`} stroke={line} strokeOpacity="0.45" />
      <path d={ticks.map((tick) => `M${tick.at} ${y - 6}V${y}`).join('')} stroke={line} strokeOpacity="0.8" />
      <path d={`M${end} ${y - rise}V${y + 3}`} stroke={line} strokeWidth="1.2" />
      {ticks.map((tick, index) =>
        index % every === 0 ? (
          <text
            key={index}
            x={tick.at}
            y={top + round(size * 1.025)}
            textAnchor="middle"
            fontSize={size}
            fill={line}
            fillOpacity="0.7"
          >
            {tick.label}
          </text>
        ) : null,
      )}
      <rect x={end - 12} y={top} width="24" height="16" fill={chip} />
      <text x={end} y={top + 11.2} textAnchor="middle" fontSize="9" fontWeight="700" fill={chipText}>
        SP
      </text>
    </g>
  );
}

/* ---------- AI 节点矩阵 ---------- */

const AI_NODES: Record<string, Point> = {
  a1: [34, 92],
  a2: [34, 148],
  a3: [34, 204],
  b1: [112, 114],
  b2: [112, 182],
  c1: [194, 98],
  c2: [194, 148],
  c3: [194, 198],
};
const AI_EDGES =
  'M34 92L112 114M112 114L34 148L112 182M112 182L194 198L252 148L194 98L112 114M112 114L194 148M112 182L34 204M112 182L194 148M194 148H252';
const AI_PATHS: Record<BannerHighlightPath, { pc: [string, string, string]; mobile: Point[] }> = {
  default: { pc: ['a2', 'b1', 'c2'], mobile: [[24, 128], [88, 96], [154, 128], [192, 128]] },
  lower: { pc: ['a3', 'b2', 'c2'], mobile: [[24, 104], [88, 144], [154, 128], [192, 128]] },
  upper: { pc: ['a1', 'b1', 'c1'], mobile: [[24, 148], [88, 128], [154, 96], [192, 96]] },
};

function aiNodeStyle(step: number, palette: Palette) {
  if (step === 0) return { fill: C.violetTint, stroke: palette.line };
  if (step === 1) return { fill: palette.node, stroke: palette.line };
  if (step === 2) return { fill: C.violet, stroke: palette.line === C.white ? C.violetTint : palette.line };
  return { fill: palette.ground, stroke: palette.soft };
}

function Square({ at: [x, y], size, ...rest }: { at: Point; size: number; fill: string; stroke?: string; strokeWidth?: number }) {
  return <rect x={x - size / 2} y={y - size / 2} width={size} height={size} {...rest} />;
}

export function NodeGraphMotif({
  layout,
  path,
  palette = PALETTES['topic-ai'],
}: {
  layout: BannerLayout;
  path: BannerHighlightPath;
  palette?: Palette;
}) {
  const route = AI_PATHS[path];
  if (layout === 'mobile') {
    return (
      <g>
        <path d={toPath(route.mobile)} stroke={palette.line} strokeWidth="1.8" />
        {route.mobile.map((point, index) =>
          index === 3 ? (
            <Square key={index} at={point} size={10} fill={palette.line} />
          ) : (
            <Square key={index} at={point} size={10} strokeWidth={1.2} {...aiNodeStyle(index, palette)} />
          ),
        )}
      </g>
    );
  }
  const out: Point = [252, 148];
  return (
    <g>
      <path d={AI_EDGES} stroke={palette.soft} strokeOpacity="0.34" />
      <path
        d={toPath([...route.pc.map((id) => AI_NODES[id]), out])}
        stroke={palette.line}
        strokeWidth="2"
      />
      {Object.entries(AI_NODES).map(([id, point]) => {
        const step = route.pc.indexOf(id);
        return (
          <Square
            key={id}
            at={point}
            size={12}
            strokeWidth={step < 0 ? 1.2 : 1.5}
            {...aiNodeStyle(step, palette)}
          />
        );
      })}
      <Square at={out} size={14} fill={palette.line} />
    </g>
  );
}

/* ---------- 设计系统色票与模数 ---------- */

function isLight(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  return ((value >> 16) * 299 + ((value >> 8) & 255) * 587 + (value & 255) * 114) / 1000 > 200;
}

export function TokenRulerMotif({
  layout,
  swatches,
  palette = PALETTES['topic-system'],
}: {
  layout: BannerLayout;
  swatches: string[];
  palette?: Palette;
}) {
  const native = palette === PALETTES['topic-system'];
  const stroke = palette.line;
  const paper = native ? C.paper : 'none';
  const wash = native ? C.wash : 'none';
  const pc = layout === 'pc';
  const swatch = (color: string, index: number) => (
    <rect
      key={index}
      x={pc ? 20 : 16}
      y={pc ? 64 + index * 38 : 52 + index * 32}
      width={pc ? 20 : 16}
      height={pc ? 34 : 28}
      fill={color}
      stroke={!native || isLight(color) ? stroke : undefined}
    />
  );
  if (!pc) {
    return (
      <g>
        {swatches.map(swatch)}
        <path d="M46 62H190" stroke={stroke} strokeWidth="1.2" />
        <rect x="46" y="82" width="52" height="42" fill={paper} stroke={stroke} />
        <rect x="106" y="82" width="84" height="42" fill={wash} stroke={stroke} />
        <rect x="46" y="132" width="144" height="44" fill={C.blue} fillOpacity="0.14" stroke={stroke} />
      </g>
    );
  }
  return (
    <g>
      {swatches.map(swatch)}
      <path d="M56 74H256" stroke={stroke} strokeWidth="1.2" />
      <path d="M56 66V80M72 70V74M88 68V74M120 66V80M168 66V80M216 66V80M256 66V80" stroke={stroke} />
      <rect x="56" y="98" width="40" height="40" fill={paper} stroke={stroke} />
      <rect x="104" y="98" width="56" height="40" fill={wash} stroke={stroke} />
      <rect x="168" y="98" width="88" height="40" stroke={stroke} strokeDasharray="3 2" />
      <rect x="56" y="150" width="96" height="62" fill={C.blue} fillOpacity="0.14" stroke={stroke} />
      <rect x="160" y="150" width="96" height="62" fill={paper} stroke={stroke} />
    </g>
  );
}

function MotifShape({ banner, layout, palette }: { banner: ResolvedBanner; layout: BannerLayout; palette: Palette }) {
  const { motif } = banner;
  switch (motif) {
    case 'regular_wave_grid':
      return <WaveMotif layout={layout} palette={palette} />;
    case 'annual_timeline_2027':
      return palette === PALETTES['topic-system'] ? (
        <CursorRuler spec={RULERS[layout]} timeline={banner.timeline} line={palette.line} chip={C.deep} chipText={C.white} />
      ) : (
        <CursorRuler spec={RULERS[layout]} timeline={banner.timeline} />
      );
    case 'ai_node_graph':
      return <NodeGraphMotif layout={layout} path={banner.highlightPath} palette={palette} />;
    case 'system_token_ruler':
      return <TokenRulerMotif layout={layout} swatches={banner.swatches} palette={palette} />;
    default: {
      const unknown: never = motif;
      return unknown;
    }
  }
}

/** 原配图形按母版坐标绘制；换用的图形等比放进宿主左侧区域。 */
export function BannerMotifLayer({ banner, layout }: { banner: ResolvedBanner; layout: BannerLayout }) {
  const palette = PALETTES[banner.template];
  const shape = <MotifShape banner={banner} layout={layout} palette={palette} />;
  if (HOME[banner.motif] === banner.template) return <g data-motif={banner.motif}>{shape}</g>;
  const [x, y, width, height] = HOST_BOX[banner.template][layout];
  return (
    <svg
      data-motif={banner.motif}
      x={x}
      y={y}
      width={width}
      height={height}
      viewBox={NATIVE_BOX[banner.motif][layout].join(' ')}
      preserveAspectRatio="xMinYMid meet"
      overflow="visible"
    >
      {shape}
    </svg>
  );
}
