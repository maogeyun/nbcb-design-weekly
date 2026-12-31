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
import { SKILL_CATEGORY_LABELS } from '@/lib/constants';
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
}

function resolveWeeklyBreadcrumbs(
  issueNumber: number,
  year?: string,
  issueLabel?: string,
): BreadcrumbItem[] {
  return [
    HOME_CRUMB,
    { ...ARCHIVE_CRUMB, label: '往期归档' },
    { label: issueLabel?.trim() || `${year ? `${year} 年` : ''}第 ${issueNumber} 期` },
  ];
}

function resolveArticleBreadcrumbs(
  ctx: ParsedBreadcrumbContext,
  issueNumber: number,
  issueId: string,
  title: string,
  issueLabel?: string,
): BreadcrumbItem[] {
  const titleCrumb: BreadcrumbItem = {
    label: truncateBreadcrumbLabel(title),
    title: title.length > BREADCRUMB_LABEL_MAX_LENGTH ? title : undefined,
  };

  if (ctx.from === 'search') {
    return [HOME_CRUMB, SEARCH_CRUMB, titleCrumb];
  }

  const weeklyFrom = ctx.weeklyFrom ?? (ctx.from === 'archive' ? 'archive' : 'home');
  const issueCrumb: BreadcrumbItem = {
    label: issueLabel?.trim() || `第 ${issueNumber} 期`,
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
export function resolveBreadcrumbs({
  pathname,
  searchParams,
  pageData,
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
    return resolveWeeklyBreadcrumbs(issueNumber, pageData?.issueYear, pageData?.issueLabel);
  }

  const skillMatch = path.match(/^\/skills\/([^/]+)$/);
  if (skillMatch) {
    const skillName = pageData?.skillName;
    if (!skillName) return null;
    const crumbs: BreadcrumbItem[] = [HOME_CRUMB, SKILLS_CRUMB];
    if (pageData?.skillCategory) {
      crumbs.push({
        label: SKILL_CATEGORY_LABELS[pageData.skillCategory],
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
    return resolveArticleBreadcrumbs(ctx, issueNumber, issueId, title, pageData?.issueLabel);
  }

  return null;
}
