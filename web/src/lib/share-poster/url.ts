import type { Locale } from '@/lib/i18n/locale';
import { SITE_ORIGIN } from '@/lib/seo';

const DROP_PARAMS = new Set(['from', 'weeklyFrom', 'issueId', 'issueNumber', 'lang']);

/** 公开分享链接：固定站点 origin + 当前路径；en 不带 lang，zh/ja 带 ?lang=。 */
export function buildShareUrl(pathname: string, locale: Locale, search = ''): string {
  const path = normalizeSharePath(pathname);
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  for (const key of [...params.keys()]) {
    if (DROP_PARAMS.has(key)) params.delete(key);
  }
  if (locale === 'zh' || locale === 'ja') params.set('lang', locale);
  const query = params.toString();
  return `${SITE_ORIGIN}${path}${query ? `?${query}` : ''}`;
}

export function normalizeSharePath(pathname: string): string {
  const trimmed = pathname.split('#')[0]?.split('?')[0] ?? '/';
  if (!trimmed || trimmed === '/') return '/';
  const withSlash = trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
  return withSlash.startsWith('/') ? withSlash : `/${withSlash}`;
}

export function isWeChatBrowser(ua = typeof navigator === 'undefined' ? '' : navigator.userAgent): boolean {
  return /MicroMessenger/i.test(ua);
}

export function isMobileBrowser(ua = typeof navigator === 'undefined' ? '' : navigator.userAgent): boolean {
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
}
