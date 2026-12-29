const SECTION_KEYS = ['/archive', '/search', '/skills', '/about'] as const;

export type NavKey = '/weekly/current' | (typeof SECTION_KEYS)[number];

export interface NavActiveContext {
  issueId?: string | null;
  from?: string | null;
  weeklyFrom?: string | null;
}

/**
 * 静态导出启用 trailingSlash，usePathname() 返回 `/archive/`；开发态返回 `/archive`。
 * 匹配前统一去掉尾斜杠，两种环境才会得到相同结果。
 */
export function resolveNavKey(
  pathname: string,
  latestIssueId: string | null,
  context: NavActiveContext = {},
): NavKey | null {
  const path = pathname.replace(/\/+$/, '') || '/';

  if (path === '/' || path === '/weekly/current') return '/weekly/current';

  const issueId = path.match(/^\/weekly\/([^/]+)$/)?.[1];
  if (issueId) {
    // 最新一期的 id 尚未取到时无法区分新旧期，先不选中，避免闪错项。
    if (!latestIssueId) return null;
    return issueId === latestIssueId ? '/weekly/current' : '/archive';
  }

  if (/^\/article\/[^/]+$/.test(path)) {
    if (context.from === 'archive' || context.weeklyFrom === 'archive') {
      return '/archive';
    }
    if (context.issueId && latestIssueId) {
      return context.issueId === latestIssueId ? '/weekly/current' : '/archive';
    }
    if (context.issueId && !latestIssueId) return null;
    return '/weekly/current';
  }

  return (
    SECTION_KEYS.find((key) => path === key || path.startsWith(`${key}/`)) ?? null
  );
}
