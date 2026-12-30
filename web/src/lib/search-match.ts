import type { Article, Skill } from '@/types';
import { CATEGORY_LABELS, SKILL_CATEGORY_LABELS } from '@/lib/constants';

const CJK_RE = /[\u3400-\u9fff]/;
const ASCII_QUERY_RE = /^[A-Za-z0-9]+(?:[\s/_+-]+[A-Za-z0-9]+)*$/;

export interface SearchFieldSet {
  title: string;
  summary: string;
  rest: string;
}

export function hasChineseText(value: string): boolean {
  return CJK_RE.test(value ?? '');
}

export function isAsciiWordQuery(query: string): boolean {
  const needle = query.trim();
  return Boolean(needle) && ASCII_QUERY_RE.test(needle) && !hasChineseText(needle);
}

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function queryTokens(query: string): string[] {
  return query
    .trim()
    .split(/[\s/_+-]+/)
    .filter(Boolean);
}

export function textMatchesQuery(text: string, query: string): boolean {
  const source = text ?? '';
  const needle = query.trim();
  if (!source || !needle) return false;

  if (isAsciiWordQuery(needle)) {
    return queryTokens(needle).every((token) => {
      const pattern = new RegExp(`\\b${escapeRegExp(token)}\\b`, 'i');
      return pattern.test(source);
    });
  }

  return source.toLowerCase().includes(needle.toLowerCase());
}

/** 3 = 标题，2 = 中文摘要/标签，1 = 正文/文件名，0 = 未命中 */
export function matchRank(fields: SearchFieldSet, query: string): number {
  if (textMatchesQuery(fields.title, query)) return 3;
  if (textMatchesQuery(fields.summary, query)) return 2;
  if (textMatchesQuery(fields.rest, query)) return 1;
  return 0;
}

export function articleSearchFields(article: Article): SearchFieldSet {
  const tags = [...(article.focus_tags ?? []), CATEGORY_LABELS[article.category]].join(' ');
  const points = (article.key_points ?? [])
    .map((point) => `${point.title} ${point.summary}`)
    .join(' ');
  return {
    title: article.title ?? '',
    summary: `${article.introduction ?? ''} ${tags} ${points}`.trim(),
    rest: `${article.source_name ?? ''} ${article.id ?? ''} ${article.original_url ?? ''}`.trim(),
  };
}

export function skillSearchFields(skill: Skill): SearchFieldSet {
  return {
    title: skill.name ?? '',
    summary: `${skill.introduction ?? ''} ${SKILL_CATEGORY_LABELS[skill.category]}`.trim(),
    rest: `${skill.id ?? ''} ${skill.file_path ?? ''} ${skill.package_path ?? ''}`.trim(),
  };
}

export function preferredArticleSummary(article: Article): string {
  if (hasChineseText(article.introduction)) return article.introduction;
  const chinesePoint = (article.key_points ?? []).find(
    (point) => hasChineseText(point.summary) || hasChineseText(point.title),
  );
  if (chinesePoint?.summary?.trim()) return chinesePoint.summary.trim();
  if (chinesePoint?.title?.trim()) return chinesePoint.title.trim();
  return article.introduction;
}

export function preferredSkillSummary(skill: Skill): string {
  if (hasChineseText(skill.introduction)) return skill.introduction;
  return skill.introduction;
}

export function compareRankThenIndex(aRank: number, bRank: number, aIndex: number, bIndex: number): number {
  if (bRank !== aRank) return bRank - aRank;
  return aIndex - bIndex;
}
