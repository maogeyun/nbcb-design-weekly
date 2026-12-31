/** 跨年 Logo 彩蛋的触发窗口与动效时长，单测见 web/scripts/verify-nye-2027.mjs。 */

export const NYE_TRIPLE_WINDOW_MS = 1500;
export const NYE_TRIPLE_COUNT = 3;
export const NYE_LONG_PRESS_MS = 450;
export const NYE_HOVER_MS = 260;
export const NYE_STAGE1_MS = 220;
export const NYE_PARTICLE_START_MS = 220;
export const NYE_PARTICLE_END_MS = 1400;
export const NYE_CARD_START_MS = 350;
export const NYE_FLIP_MS = 420;
export const NYE_CARD_HOLD_MS = 2600;
export const NYE_TOTAL_MS = 3000;
export const NYE_PARTICLE_MIN = 28;
export const NYE_PARTICLE_MAX = 36;

export const NYE_COPY_KEY = '跨年快乐 · 2027 继续留住好判断';

export type NyeTriggerDecision =
  | { action: 'home' }
  | { action: 'easter-egg' }
  | { action: 'ignore' };

/** 内页单击放行回首页；首页单击、1.5s 内第 3 击、长按一律触发彩蛋。 */
export function decideLogoTrigger(input: {
  isHome: boolean;
  clickTimes: number[];
  now: number;
  longPress?: boolean;
}): NyeTriggerDecision {
  if (input.longPress) return { action: 'easter-egg' };
  const recent = input.clickTimes.filter((time) => input.now - time <= NYE_TRIPLE_WINDOW_MS);
  if (recent.length >= NYE_TRIPLE_COUNT) return { action: 'easter-egg' };
  if (input.isHome) return { action: 'easter-egg' };
  return { action: 'home' };
}

export function pruneClickTimes(clickTimes: number[], now: number): number[] {
  return clickTimes.filter((time) => now - time <= NYE_TRIPLE_WINDOW_MS);
}
