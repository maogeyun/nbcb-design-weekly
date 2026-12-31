/**
 * 站点界面语言的解析规则。纯函数，不依赖 React 与 DOM。
 * 优先级：?lang= > localStorage > navigator.language > zh。
 */

export const LOCALES = ['zh', 'en', 'ja'] as const;
export type Locale = (typeof LOCALES)[number];
export type OverlayLocale = Exclude<Locale, 'zh'>;

export const DEFAULT_LOCALE: Locale = 'zh';
export const LOCALE_QUERY_KEY = 'lang';
export const LOCALE_STORAGE_KEY = 'moyu-locale';

export const HTML_LANG: Record<Locale, string> = { zh: 'zh-CN', en: 'en', ja: 'ja' };

export const LOCALE_OPTIONS: Record<Locale, { short: string; name: string }> = {
  zh: { short: '中', name: '中文' },
  en: { short: 'EN', name: 'English' },
  ja: { short: '日', name: '日本語' },
};

export type LocaleSource = 'query' | 'storage' | 'navigator' | 'default';

export interface LocaleInput {
  query?: string | null;
  stored?: string | null;
  navigatorLanguage?: string | null;
}

export interface LocaleResolution {
  locale: Locale;
  source: LocaleSource;
}

/** 只接受 zh / en / ja 三个规范值。 */
export function parseLocale(value: unknown): Locale | null {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
    ? (value as Locale)
    : null;
}

export function matchNavigatorLocale(language: string | null | undefined): Locale | null {
  const value = (language ?? '').trim().toLowerCase();
  if (value.startsWith('ja')) return 'ja';
  if (value.startsWith('en')) return 'en';
  return null;
}

/** 非法取值视为未提供，继续看下一级。 */
export function resolveLocale(input: LocaleInput): LocaleResolution {
  const query = parseLocale(input.query);
  if (query) return { locale: query, source: 'query' };
  const stored = parseLocale(input.stored);
  if (stored) return { locale: stored, source: 'storage' };
  const detected = matchNavigatorLocale(input.navigatorLanguage);
  if (detected) return { locale: detected, source: 'navigator' };
  return { locale: DEFAULT_LOCALE, source: 'default' };
}

export function readLocaleQuery(search: string): string | null {
  return new URLSearchParams(search).get(LOCALE_QUERY_KEY);
}

/** 手动切换后：URL 带 ?lang= 时改写为新值，否则保持原样。返回带「?」的查询串或空串。 */
export function syncLocaleQuery(search: string, locale: Locale): string {
  const params = new URLSearchParams(search);
  if (!params.has(LOCALE_QUERY_KEY)) return search;
  params.set(LOCALE_QUERY_KEY, locale);
  return `?${params.toString()}`;
}

/** 页内筛选重写查询串时保留 ?lang=。 */
export function preserveLocaleQuery(next: URLSearchParams, current: string): URLSearchParams {
  const lang = readLocaleQuery(current);
  if (lang !== null && !next.has(LOCALE_QUERY_KEY)) next.set(LOCALE_QUERY_KEY, lang);
  return next;
}

export function withLocaleQuery(search: string, locale: Locale): string {
  const params = new URLSearchParams(search);
  params.set(LOCALE_QUERY_KEY, locale);
  return `?${params.toString()}`;
}
