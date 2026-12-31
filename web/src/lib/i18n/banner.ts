/**
 * Banner 与特刊目录的界面文案。banner-core 前后台共用且按中文校验，
 * 这里只在解析完成后改写展示文字，后台不受影响。
 */
import {
  parseIndexItem,
  resolveBanner,
  resolveSpecialChapters,
  type BannerIndexItem,
  type BannerSource,
  type ResolvedBanner,
  type SpecialChapter,
} from '@/lib/banner-core.mjs';
import { chapterNumeral, chapterNumeralAt } from './enums';
import type { Locale } from './locale';
import type { MessageKey } from './messages';
import { mergeOverlay, type IssueOverlayExtras } from './overlay';
import { getI18n, translate } from './translate';

const FIXED: MessageKey[] = ['特刊', '跨年特刊', 'AI 专题', '专题期', '年度盘点', '编辑手记', 'AI 与设计判断', '致读者的跨年信'];

const PATTERNS: [RegExp, MessageKey, string[]][] = [
  [/^回看\s*(\d{4})$/, '回看 {year}', ['year']],
  [/^(\d{4})\s*之问$/, '{year} 之问', ['year']],
  [/^带进\s*(\d{4})\s*的问题$/, '带进 {year} 的问题', ['year']],
  [/^(\d+)\s*期主线复盘$/, '{n} 期主线复盘', ['n']],
  [/^(\d+)\s*篇年度趋势$/, '{n} 篇年度趋势', ['n']],
  [/^(\d+)\s*篇精读$/, '{n} 篇精读', ['n']],
  [/^(\d+)\s*章$/, '{n} 章', ['n']],
  [/^摸鱼周刊第\s*(\d+)\s*期封面$/, '摸鱼周刊第 {n} 期封面', ['n']],
  [/^摸鱼周刊\s*(\d{4})\s*特刊封面$/, '摸鱼周刊 {year} 特刊封面', ['year']],
  [/^摸鱼周刊第\s*(\d+)\s*期 AI 前沿专题封面$/, '摸鱼周刊第 {n} 期 AI 前沿专题封面', ['n']],
  [/^摸鱼周刊第\s*(\d+)\s*期设计系统专题封面$/, '摸鱼周刊第 {n} 期设计系统专题封面', ['n']],
  [
    /^摸鱼周刊\s*(\d{4})\s*跨年特刊：回顾\s*(\d{4})\s*年\s*(\d+)\s*期内容$/,
    '摸鱼周刊 {year} 跨年特刊：回顾 {prev} 年 {n} 期内容',
    ['year', 'prev', 'n'],
  ],
];

/** 已知的固定标签换成当前语言，未知文字原样返回。 */
export function localizeBannerText(value: string, locale: Locale): string {
  if (locale === 'zh' || !value) return value;
  const text = value.trim();
  const fixed = FIXED.find((key) => key === text);
  if (fixed) return translate(locale, fixed);
  for (const [pattern, key, names] of PATTERNS) {
    const match = pattern.exec(text);
    if (match) return translate(locale, key, Object.fromEntries(names.map((name, i) => [name, match[i + 1]])));
  }
  return value;
}

function localizeKicker(value: string, locale: Locale): string {
  const match = /^(本期阅读主线|特刊阅读主线)\s*·\s*(.+)$/.exec(value);
  if (!match) return value;
  const i18n = getI18n(locale);
  return locale === 'en' ? match[2] : i18n.withEn(i18n.t(match[1] as MessageKey), match[2]);
}

/** 「壹 · 回看 2026」这类章节标题。 */
export function localizeChapterTitle(value: string, locale: Locale): string {
  if (locale === 'zh' || !value) return value;
  const match = /^([壹贰叁肆伍陆柒捌玖拾])\s*·\s*(.+)$/.exec(value.trim());
  if (!match) return localizeBannerText(value, locale);
  return `${chapterNumeral(match[1], locale)} · ${localizeBannerText(match[2], locale)}`;
}

export function localizeIndexItem(item: string, index: number, locale: Locale): BannerIndexItem {
  const parsed = parseIndexItem(item);
  if (locale === 'zh') return parsed;
  return {
    numeral: parsed.numeral ? chapterNumeral(parsed.numeral, locale) : chapterNumeralAt(index, locale),
    name: localizeBannerText(parsed.name, locale),
    note: localizeBannerText(parsed.note, locale),
  };
}

export function resolveLocalizedChapters(issue: BannerSource, locale: Locale): SpecialChapter[] {
  const chapters = resolveSpecialChapters(issue);
  if (locale === 'zh') return chapters;
  return chapters.map((chapter) => ({
    ...chapter,
    title: localizeChapterTitle(chapter.title, locale),
    label: localizeChapterTitle(chapter.label, locale),
  }));
}

/** 导览项保留中文序号供解析，展示时再由 localizeIndexItem 转换。 */
export function resolveLocalizedBanner(issue: BannerSource & IssueOverlayExtras, locale: Locale): ResolvedBanner {
  const banner = resolveBanner(issue);
  if (locale === 'zh') return banner;
  const text = (value: string) => localizeBannerText(value, locale);
  const index = banner.template === 'special-2027';
  const localized: ResolvedBanner = {
    ...banner,
    stamp: text(banner.stamp),
    alt: text(banner.alt),
    card: banner.card && {
      ...banner.card,
      kicker: localizeKicker(banner.card.kicker, locale),
      count: banner.card.count.split(' · ').map(text).join(' · '),
      items: index ? banner.card.items : banner.card.items.map((item) => localizeChapterTitle(item, locale)),
    },
  };
  const patch = issue.banner_overlay;
  if (!patch) return localized;
  const header = patch.header_label;
  const secondary = patch.secondary_label;
  return mergeOverlay(localized, {
    stamp: patch.stamp_text,
    header,
    mobileHeader: header,
    secondary,
    mobileSecondary: index && typeof secondary === 'string' ? secondary.split(' · ').slice(1).join(' · ') : undefined,
    title: patch.title,
    subtitle: patch.subtitle,
    timeline: patch.timeline,
    rulerLabels: patch.ruler_labels,
    card: patch.card,
    alt: patch.alt,
  });
}
