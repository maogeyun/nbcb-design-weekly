import type { ArticleCategory, ArticleInfographic, SkillCategory } from '@/types';
import type { SpineBadgeMeta, SpineBadgeVariant } from '@/lib/spine-badge';
import { ABOUT_I18N, type AboutCopy } from './about';
import { BADGE_I18N } from './badges';
import {
  CATEGORY_I18N,
  INFOGRAPHIC_I18N,
  ORIGINAL_LANGUAGE_I18N,
  STAGE_I18N,
  hotKeywords,
  type ContentLanguage,
} from './enums';
import { HTML_LANG, LOCALES, type Locale } from './locale';
import { MESSAGES, type MessageKey, type MessageVars } from './messages';

const PLACEHOLDER_RE = /\{(\w+)(?::([^:}]*):([^}]*))?\}/g;

export function interpolate(template: string, vars?: MessageVars): string {
  if (!vars) return template;
  return template.replace(PLACEHOLDER_RE, (raw, name: string, one?: string, other?: string) => {
    if (!(name in vars)) return raw;
    const value = vars[name];
    if (one !== undefined) return Number(value) === 1 ? one : (other ?? one);
    return String(value);
  });
}

export function translate(locale: Locale, key: MessageKey, vars?: MessageVars): string {
  if (locale === 'zh') return interpolate(key, vars);
  const entry: readonly [string, string] | undefined = MESSAGES[key];
  const template = entry?.[locale === 'en' ? 0 : 1] || key;
  return interpolate(template, vars);
}

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 只解析 YYYY-MM-DD 前缀，不经过时区换算。中文沿用原始写法。 */
export function formatDate(value: string, locale: Locale): string {
  if (locale === 'zh' || !value) return value;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return value;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (month < 1 || month > 12 || day < 1 || day > 31) return value;
  return locale === 'en' ? `${EN_MONTHS[month - 1]} ${day}, ${year}` : `${year}年${month}月${day}日`;
}

export function isMessageKey(value: string): value is MessageKey {
  return Object.prototype.hasOwnProperty.call(MESSAGES, value);
}

/** 数据里的固定期次名与特刊标签按模板改写，其余原样返回。 */
export function localizeIssueText(value: string, locale: Locale): string {
  if (locale === 'zh' || !value) return value;
  const text = value.trim();
  let m = /^(\d{4})\s*年第\s*(\d+)\s*期$/.exec(text);
  if (m) return translate(locale, '{year} 年第 {n} 期', { year: m[1], n: m[2] });
  m = /^第\s*(\d+)\s*期$/.exec(text);
  if (m) return translate(locale, '第 {n} 期', { n: m[1] });
  m = /^摸鱼周刊\s*·\s*(\d{4})\s*跨年特刊$/.exec(text);
  if (m) return translate(locale, '摸鱼周刊 · {year} 跨年特刊', { year: m[1] });
  if (text === '跨年特刊' || text === '特刊') return translate(locale, text);
  return value;
}

const PAGE_TITLE_KEYS: MessageKey[] = ['往期归档', '全站检索', '设计技能库', '关于周刊', '文章详情', '期次详情', '技能详情', '本期周刊'];
const ZH_SITE = '摸鱼周刊';
const SITE_TITLES: Record<Locale, string> = {
  zh: ZH_SITE,
  en: 'Moyu Weekly',
  ja: 'Moyu週刊',
};

function siteTitle(locale: Locale): string {
  return SITE_TITLES[locale];
}

function splitDocumentTitle(source: string): { name: string | null; matched: boolean } {
  for (const site of Object.values(SITE_TITLES)) {
    if (source === site) return { name: null, matched: true };
    const suffix = ` · ${site}`;
    if (source.endsWith(suffix)) return { name: source.slice(0, -suffix.length), matched: true };
  }
  return { name: source, matched: false };
}

function pageTitleKey(name: string): MessageKey | null {
  for (const key of PAGE_TITLE_KEYS) {
    if (name === key || name === translate('en', key) || name === translate('ja', key)) return key;
  }
  return null;
}

function localizeIssueTitle(value: string, locale: Locale): string {
  if (locale !== 'zh') return localizeIssueText(value, locale);
  const text = value.trim();
  let match = /^Issue\s+(\d+),\s+(\d{4})$/.exec(text);
  if (match) return `${match[2]} 年第 ${match[1]} 期`;
  match = /^Issue\s+(\d+)$/.exec(text);
  if (match) return `第 ${match[1]} 期`;
  match = /^(\d{4})年\s*第(\d+)号$/.exec(text);
  if (match) return `${match[1]} 年第 ${match[2]} 期`;
  match = /^第(\d+)号$/.exec(text);
  if (match) return `第 ${match[1]} 期`;
  if (text === 'Moyu Weekly · 2027 New Year Special' || text === 'Moyu週刊 · 2027 年越し特集号') {
    return '摸鱼周刊 · 2027 跨年特刊';
  }
  return localizeIssueText(value, 'zh');
}

function localizePageLabel(name: string, locale: Locale): string {
  const key = pageTitleKey(name);
  if (key) return locale === 'zh' ? key : translate(locale, key);
  return localizeIssueTitle(name, locale);
}

/** 把构建期 <title> 换成当前语言。override 用于替换正文标题。支持中/英/日站点后缀互转。 */
export function localizeDocumentTitle(source: string, locale: Locale, override?: string | null): string {
  const site = siteTitle(locale);
  const parsed = splitDocumentTitle(source);
  if (!parsed.matched && !override?.trim()) return source;
  if (parsed.name == null) return site;
  const label = override?.trim() || localizePageLabel(parsed.name, locale);
  return `${label} · ${site}`;
}

export interface I18n {
  locale: Locale;
  htmlLang: string;
  t: (key: MessageKey, vars?: MessageVars) => string;
  siteName: string;
  category: (key: ArticleCategory) => string;
  stage: (key: SkillCategory) => string;
  role: string;
  applicability: (key: SkillCategory) => string;
  infographic: (type: ArticleInfographic['type']) => string;
  badge: (variant: SpineBadgeVariant) => SpineBadgeMeta;
  about: AboutCopy;
  hotKeywords: string[];
  date: (value: string) => string;
  minutes: (n: number) => string;
  readTime: (n: number) => string;
  issue: (n: number) => string;
  issueYear: (year: string | number, n: number) => string;
  issueText: (value: string) => string;
  download: (filename?: string) => string;
  downloadToast: (filename?: string | null) => string;
  originalLanguage: (language: ContentLanguage) => string | null;
  /** 中文 / 日文保留装饰性英文副标，英文界面去掉重复。 */
  withEn: (label: string, en: string) => string;
}

function createI18n(locale: Locale): I18n {
  const t = (key: MessageKey, vars?: MessageVars) => translate(locale, key, vars);
  const role = t('设计 / 产品');
  return {
    locale,
    htmlLang: HTML_LANG[locale],
    t,
    siteName: t(ZH_SITE),
    category: (key) => CATEGORY_I18N[locale][key],
    stage: (key) => STAGE_I18N[locale][key],
    role,
    applicability: (key) => `${STAGE_I18N[locale][key]} · ${role}`,
    infographic: (type) => INFOGRAPHIC_I18N[locale][type],
    badge: (variant) => BADGE_I18N[locale][variant],
    about: ABOUT_I18N[locale],
    hotKeywords: hotKeywords(locale),
    date: (value) => formatDate(value, locale),
    minutes: (n) => t('约 {n} 分钟', { n }),
    readTime: (n) => t('预计阅读 {n} 分钟', { n }),
    issue: (n) => t('第 {n} 期', { n }),
    issueYear: (year, n) => t('{year} 年第 {n} 期', { year, n }),
    issueText: (value) => localizeIssueText(value, locale),
    download: (filename) => {
      const ext = filename?.match(/\.[a-z0-9]+$/i)?.[0];
      return ext ? t('下载 Skill ({ext})', { ext: ext.toLowerCase() }) : t('下载 Skill');
    },
    downloadToast: (filename) => {
      const name = filename?.trim();
      return name ? t('已开始下载 {name}', { name }) : t('已开始下载');
    },
    originalLanguage: (language) => ORIGINAL_LANGUAGE_I18N[locale][language],
    withEn: (label, en) => (locale === 'en' ? label : `${label} · ${en}`),
  };
}

const INSTANCES = Object.fromEntries(LOCALES.map((locale) => [locale, createI18n(locale)])) as Record<Locale, I18n>;

export function getI18n(locale: Locale): I18n {
  return INSTANCES[locale] ?? INSTANCES.zh;
}
