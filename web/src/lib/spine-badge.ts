/**
 * 蓝脊徽章解析。纯函数，不依赖 React 与 DOM，
 * 单测见 web/scripts/verify-spine-badge.mjs。
 *
 * 优先级：会话彩蛋覆写 > 时间节点 > 期次 badgeVariant > 栏目筛选 / 路由 > 00 兜底。
 */

export const SPINE_BADGE_VARIANTS = [
  '00-Default-Classic',
  '01-UI-Design',
  '02-Experience',
  '03-AI-Frontier',
  '04-NewYear-Special',
  '05-Annual-Review',
  '06-Anniversary',
  '07-Archive-Folder',
  '08-Design-System',
  '09-Motion-Interaction',
  '10-User-Research',
  '11-Design-Engineering',
  '12-Skills-Lab',
  '13-Global-Search',
  '14-About-Colophon',
  '15-Friday-Moyu',
] as const;

export type SpineBadgeVariant = (typeof SPINE_BADGE_VARIANTS)[number];

export const DEFAULT_SPINE_BADGE: SpineBadgeVariant = '00-Default-Classic';
export const FRIDAY_SPINE_BADGE: SpineBadgeVariant = '15-Friday-Moyu';

export interface SpineBadgeMeta {
  label: string;
  copy: string;
}

export const SPINE_BADGE_META: Record<SpineBadgeVariant, SpineBadgeMeta> = {
  '00-Default-Classic': { label: '默认常驻', copy: '这周的好文章已经捞上来了，挑一篇慢慢读。' },
  '01-UI-Design': { label: 'UI设计', copy: '一个像素的偏差，编辑部也会多看一眼。' },
  '02-Experience': { label: '设计经验', copy: '倒杯咖啡，听听别人踩过的坑。' },
  '03-AI-Frontier': { label: 'AI前沿', copy: '工具每周都在变，判断力得自己攒。' },
  '04-NewYear-Special': { label: '跨年特刊', copy: '新年快乐。新的一年，继续一起好好做设计。' },
  '05-Annual-Review': { label: '年度回顾', copy: '戴上眼镜回头看，这一年读过的都算数。' },
  '06-Anniversary': { label: '周年里程碑', copy: '又到一个值得盖章纪念的日子，谢谢你一直在读。' },
  '07-Archive-Folder': { label: '往期归档', copy: '书签夹好了，往期都在这里等你翻。' },
  '08-Design-System': { label: '设计系统', copy: '锚点对齐了，剩下的交给组件。' },
  '09-Motion-Interaction': { label: '动效交互', copy: '好的动效只出现一下，然后把注意力还给内容。' },
  '10-User-Research': { label: '用户研究', copy: '先别急着画，去问问真正用它的人。' },
  '11-Design-Engineering': { label: '设计工程', copy: '设计和代码之间的那道缝，我们一起补上。' },
  '12-Skills-Lab': { label: '技能库', copy: '卡住的时候来这里，总有一个方法能用上。' },
  '13-Global-Search': { label: '全站检索', copy: '雷达已开启，文章和方法都能搜到。' },
  '14-About-Colophon': { label: '关于页', copy: '这是摸鱼周刊的版权页，感谢翻到这里。' },
  '15-Friday-Moyu': { label: '周五摸鱼', copy: '墨镜戴好，这会儿的阅读时间名正言顺。' },
};

export function isSpineBadgeVariant(value: unknown): value is SpineBadgeVariant {
  return typeof value === 'string' && (SPINE_BADGE_VARIANTS as readonly string[]).includes(value);
}

export function parseSpineBadgeVariant(value: unknown): SpineBadgeVariant | null {
  return isSpineBadgeVariant(value) ? value : null;
}

export function spineBadgeCode(variant: SpineBadgeVariant): string {
  return variant.slice(0, 2);
}

/** 本地时间 12/31 至 1/3，含首尾两天。 */
export function isNewYearWindow(now: Date): boolean {
  const month = now.getMonth();
  const day = now.getDate();
  return (month === 11 && day === 31) || (month === 0 && day <= 3);
}

/** 本地时间周五 15:00（含）至 18:00（不含）。 */
export function isFridayMoyuWindow(now: Date): boolean {
  const hour = now.getHours();
  return now.getDay() === 5 && hour >= 15 && hour < 18;
}

export function resolveTimeBadge(now: Date | null | undefined): SpineBadgeVariant | null {
  if (!now || Number.isNaN(now.getTime())) return null;
  if (isNewYearWindow(now)) return '04-NewYear-Special';
  if (isFridayMoyuWindow(now)) return FRIDAY_SPINE_BADGE;
  return null;
}

function normalize(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/';
}

export function resolveRouteBadge(pathname: string): SpineBadgeVariant | null {
  const path = normalize(pathname);
  if (path === '/archive') return '07-Archive-Folder';
  if (path === '/skills' || /^\/skills\/[^/]+$/.test(path)) return '12-Skills-Lab';
  if (path === '/search') return '13-Global-Search';
  if (path === '/about') return '14-About-Colophon';
  return null;
}

export function resolveCategoryBadge(category: string | null | undefined): SpineBadgeVariant | null {
  switch (category) {
    case 'ui_design':
      return '01-UI-Design';
    case 'design_experience':
      return '02-Experience';
    case 'ai_frontier':
      return '03-AI-Frontier';
    default:
      return null;
  }
}

/** 期次覆写只作用于属于该期的页面：首页、周刊页、文章页。 */
export function isIssueScopedPath(pathname: string): boolean {
  const path = normalize(pathname);
  return path === '/' || /^\/(weekly|article)\/[^/]+$/.test(path);
}

export type SpineBadgeSource = 'session' | 'time' | 'issue' | 'category' | 'route' | 'default';

export interface SpineBadgeInput {
  sessionOverride?: unknown;
  /** 仅在客户端挂载后传入；SSR 阶段为空。 */
  timeBadge?: SpineBadgeVariant | null;
  issueBadge?: unknown;
  category?: string | null;
  pathname: string;
}

export interface SpineBadgeResolution {
  variant: SpineBadgeVariant;
  source: SpineBadgeSource;
}

export function resolveSpineBadge(input: SpineBadgeInput): SpineBadgeResolution {
  const session = parseSpineBadgeVariant(input.sessionOverride);
  if (session) return { variant: session, source: 'session' };

  const time = parseSpineBadgeVariant(input.timeBadge);
  if (time) return { variant: time, source: 'time' };

  const issue = isIssueScopedPath(input.pathname) ? parseSpineBadgeVariant(input.issueBadge) : null;
  if (issue) return { variant: issue, source: 'issue' };

  // 归档页也有栏目筛选，选中栏目时优先于路由默认。
  const category = resolveCategoryBadge(input.category);
  if (category) return { variant: category, source: 'category' };

  const route = resolveRouteBadge(input.pathname);
  if (route) return { variant: route, source: 'route' };

  return { variant: DEFAULT_SPINE_BADGE, source: 'default' };
}

/* ---------- 连击 ---------- */

/** 相邻两次点击的最大间隔。 */
export const COMBO_WINDOW_MS = 450;
export const BUBBLE_DURATION_MS = 2800;

export interface ComboState {
  count: number;
  lastAt: number;
}

export const IDLE_COMBO: ComboState = { count: 0, lastAt: 0 };

export function advanceCombo(state: ComboState, now: number): ComboState {
  const continued = state.count > 0 && now - state.lastAt <= COMBO_WINDOW_MS;
  return { count: continued ? state.count + 1 : 1, lastAt: now };
}

/** 点击当下立即执行的动作。 */
export function immediateComboAction(count: number): 'bubble' | 'stamp' | 'drawer' | 'none' {
  if (count === 1) return 'bubble';
  if (count === 3) return 'stamp';
  if (count >= 7) return 'drawer';
  return 'none';
}

/** 连击窗口结束后执行的动作。5 连击延后结算，继续点到 7 时不会改动覆写。 */
export function settledComboAction(count: number): 'route' | 'toggle-friday' | 'none' {
  if (count === 1) return 'route';
  if (count === 5 || count === 6) return 'toggle-friday';
  return 'none';
}

export function toggleFridayOverride(current: SpineBadgeVariant | null): SpineBadgeVariant | null {
  return current === FRIDAY_SPINE_BADGE ? null : FRIDAY_SPINE_BADGE;
}

export function resolveRouteAction(pathname: string): 'archive-filter' | 'search' | null {
  const path = normalize(pathname);
  if (path === '/archive') return 'archive-filter';
  if (path === '/search') return 'search';
  return null;
}
