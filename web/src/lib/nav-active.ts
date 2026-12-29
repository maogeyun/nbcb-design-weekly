const SECTION_KEYS = ['/archive', '/search', '/skills', '/about'] as const;

export type NavKey = '/weekly/current' | (typeof SECTION_KEYS)[number];

/**
 * 静态导出启用 trailingSlash，usePathname() 返回 `/archive/`；开发态返回 `/archive`。
 * 匹配前统一去掉尾斜杠，两种环境才会得到相同结果。
 */
export function resolveNavKey(
  pathname: string,
  latestIssueId: string | null,
): NavKey | null {
  const path = pathname.replace(/\/+$/, '') || '/';

  if (path === '/' || path === '/weekly/current') return '/weekly/current';

  const issueId = path.match(/^\/weekly\/([^/]+)$/)?.[1];
  if (issueId) {
    // 最新一期的 id 尚未取到时无法区分新旧期，先不选中，避免闪错项。
    if (!latestIssueId) return null;
    return issueId === latestIssueId ? '/weekly/current' : '/archive';
  }

  return (
    SECTION_KEYS.find((key) => path === key || path.startsWith(`${key}/`)) ?? null
  );
}
