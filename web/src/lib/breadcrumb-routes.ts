import type { ParsedBreadcrumbContext } from '@/lib/app-link';
import { buildAppHref, parseBreadcrumbContext } from '@/lib/app-link';
import { normalizePathname } from '@/lib/path';
import {
  ARCHIVE_CRUMB,
  HOME_CRUMB,
  SEARCH_CRUMB,
  SKILLS_CRUMB,
  truncateBreadcrumbLabel,
  BREADCRUMB_LABEL_MAX_LENGTH,
  type BreadcrumbItem,
} from '@/lib/breadcrumbs';
import type { Locale } from '@/lib/i18n/locale';
import type { LocaleOverlay } from '@/lib/i18n/overlay';
import { getI18n, isMessageKey } from '@/lib/i18n/translate';
import type { SkillCategory } from '@/types';

export interface BreadcrumbPageData {
  issueNumber?: number;
  issueId?: string;
  issueYear?: string;
  issueLabel?: string;
  title?: string;
  skillName?: string;
  skillCategory?: SkillCategory;
}

export interface ResolveBreadcrumbsInput {
  pathname: string;
  searchParams: Pick<URLSearchParams, 'get'>;
  pageData?: BreadcrumbPageData | null;
  locale?: Locale;
}

/** 用译文覆盖面包屑里的正文标题。 */
export function localizeBreadcrumbData(
  pathname: string,
  pageData: BreadcrumbPageData | null | undefined,
  overlay: LocaleOverlay,
): BreadcrumbPageData | null | undefined {
  const match = /^\/(weekly|article|skills)\/([^/]+)$/.exec(normalizePathname(pathname));
  if (!pageData || !match) return pageData;
  const [, kind, id] = match;
  const read = (table: LocaleOverlay['issues'], key: string | undefined, field: string) => {
    const value = key ? table[key]?.[field] : undefined;
    return typeof value === 'string' && value.trim() ? value : undefined;
  };
  const issueLabel = pageData.issueLabel
    ? (read(overlay.issues, pageData.issueId, kind === 'article' ? 'special_badge' : 'title') ?? pageData.issueLabel)
    : undefined;
  if (kind === 'skills') return { ...pageData, skillName: read(overlay.skills, id, 'name') ?? pageData.skillName };
  if (kind === 'article') return { ...pageData, issueLabel, title: read(overlay.articles, id, 'title') ?? pageData.title };
  return { ...pageData, issueLabel };
}

function resolveWeeklyBreadcrumbs(
  issueNumber: number,
  year: string | undefined,
  issueLabel: string | undefined,
  locale: Locale,
): BreadcrumbItem[] {
  const i18n = getI18n(locale);
  const fallback =
    locale === 'zh'
      ? `${year ? `${year} 年` : ''}第 ${issueNumber} 期`
      : year
        ? i18n.issueYear(year, issueNumber)
        : i18n.issue(issueNumber);
  return [
    HOME_CRUMB,
    { ...ARCHIVE_CRUMB, label: '往期归档' },
    { label: i18n.issueText(issueLabel?.trim() || '') || fallback },
  ];
}

function resolveArticleBreadcrumbs(
  ctx: ParsedBreadcrumbContext,
  issueNumber: number,
  issueId: string,
  title: string,
  issueLabel: string | undefined,
  locale: Locale,
): BreadcrumbItem[] {
  const i18n = getI18n(locale);
  const titleCrumb: BreadcrumbItem = {
    label: truncateBreadcrumbLabel(title),
    title: title.length > BREADCRUMB_LABEL_MAX_LENGTH ? title : undefined,
  };

  if (ctx.from === 'search') {
    return [HOME_CRUMB, SEARCH_CRUMB, titleCrumb];
  }

  const weeklyFrom = ctx.weeklyFrom ?? (ctx.from === 'archive' ? 'archive' : 'home');
  const issueCrumb: BreadcrumbItem = {
    label: i18n.issueText(issueLabel?.trim() || '') || i18n.issue(issueNumber),
    href: buildAppHref(`/weekly/${issueId}`, {
      from: weeklyFrom === 'archive' ? 'archive' : 'home',
    }),
  };

  if (ctx.from === 'weekly' && ctx.weeklyFrom === 'archive') {
    return [HOME_CRUMB, ARCHIVE_CRUMB, issueCrumb, titleCrumb];
  }

  return [HOME_CRUMB, issueCrumb, titleCrumb];
}

/** Resolve breadcrumb trail from pathname, query context, and optional page data. */
export function resolveBreadcrumbs(input: ResolveBreadcrumbsInput): BreadcrumbItem[] | null {
  const crumbs = resolveTrail(input);
  const locale = input.locale ?? 'zh';
  if (!crumbs || locale === 'zh') return crumbs;
  const { t } = getI18n(locale);
  return crumbs.map((crumb) =>
    crumb.href && isMessageKey(crumb.label) ? { ...crumb, label: t(crumb.label) } : crumb,
  );
}

function resolveTrail({
  pathname,
  searchParams,
  pageData,
  locale = 'zh',
}: ResolveBreadcrumbsInput): BreadcrumbItem[] | null {
  const path = normalizePathname(pathname);

  if (path === '/' || path.startsWith('/admin')) {
    return null;
  }

  // 归档 / 搜索 / 技能 / 关于在 V2 稿中不展示面包屑，由页头承担层级。
  if (
    path === '/archive' ||
    path === '/search' ||
    path === '/skills' ||
    path === '/about'
  ) {
    return null;
  }

  const ctx = parseBreadcrumbContext(searchParams);

  const weeklyMatch = path.match(/^\/weekly\/([^/]+)$/);
  if (weeklyMatch) {
    const issueNumber = pageData?.issueNumber;
    if (issueNumber == null) return null;
    return resolveWeeklyBreadcrumbs(issueNumber, pageData?.issueYear, pageData?.issueLabel, locale);
  }

  const skillMatch = path.match(/^\/skills\/([^/]+)$/);
  if (skillMatch) {
    const skillName = pageData?.skillName;
    if (!skillName) return null;
    const crumbs: BreadcrumbItem[] = [HOME_CRUMB, SKILLS_CRUMB];
    if (pageData?.skillCategory) {
      crumbs.push({
        label: getI18n(locale).stage(pageData.skillCategory),
        href: `/skills?category=${pageData.skillCategory}`,
      });
    }
    crumbs.push({
      label: truncateBreadcrumbLabel(skillName),
      title: skillName.length > BREADCRUMB_LABEL_MAX_LENGTH ? skillName : undefined,
    });
    return crumbs;
  }

  const articleMatch = path.match(/^\/article\/([^/]+)$/);
  if (articleMatch) {
    const issueNumber = pageData?.issueNumber ?? ctx.issueNumber;
    const issueId = pageData?.issueId ?? ctx.issueId;
    const title = pageData?.title;
    if (issueNumber == null || !issueId || !title) {
      return null;
    }
    return resolveArticleBreadcrumbs(ctx, issueNumber, issueId, title, pageData?.issueLabel, locale);
  }

  return null;
}
