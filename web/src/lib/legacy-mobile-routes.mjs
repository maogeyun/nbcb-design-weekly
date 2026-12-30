// 已退役的 /m/* 到 V2 路由的映射。middleware（运行时 301）与静态导出跳转壳页共用。

/** @type {ReadonlyArray<readonly [string, string]>} */
export const LEGACY_MOBILE_PAGES = [
  ['', '/'],
  ['archive', '/archive'],
  ['skills', '/skills'],
  ['search', '/search'],
  ['about', '/about'],
];

/** 旧 /m/<section>/:id → /<target>/:id。@type {ReadonlyArray<readonly [string, string]>} */
export const LEGACY_MOBILE_DETAILS = [
  ['weekly', 'weekly'],
  ['issues', 'weekly'],
  ['article', 'article'],
  ['skills', 'skills'],
];

export const LEGACY_MOBILE_ID_RE = /^[A-Za-z0-9_-]+$/;

/**
 * @param {string} pathname
 * @returns {{ target: string, matched: boolean } | null} 非 /m 路径返回 null；未识别的 /m/* 兜底到首页。
 */
export function resolveLegacyMobilePath(pathname) {
  if (pathname !== '/m' && !pathname.startsWith('/m/')) return null;

  const rest = pathname.slice(2).replace(/^\/|\/$/g, '');
  const page = LEGACY_MOBILE_PAGES.find(([from]) => from === rest);
  if (page) return { target: page[1], matched: true };

  const [section, id, ...extra] = rest.split('/');
  const detail = LEGACY_MOBILE_DETAILS.find(([from]) => from === section);
  if (detail && id && extra.length === 0 && LEGACY_MOBILE_ID_RE.test(id)) {
    return { target: `/${detail[1]}/${id}`, matched: true };
  }

  return { target: '/', matched: false };
}
