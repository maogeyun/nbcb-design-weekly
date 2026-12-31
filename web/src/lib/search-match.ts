import type { Article, Skill } from '@/types';
import { CATEGORY_LABELS, SKILL_CATEGORY_LABELS } from '@/lib/constants';
import { CATEGORY_I18N, STAGE_I18N, expandSearchQuery } from '@/lib/i18n/enums';
import type { Locale } from '@/lib/i18n/locale';
import { hasCjk, hasKana } from '@/lib/i18n/text';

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

const LATIN_TOKEN_RE = /^[a-z0-9\u00c0-\u024f]+$/;

export function normalizeSearchText(value: string): string {
  return (value ?? '').normalize('NFKC').toLowerCase();
}

/** 英日界面的分词：按空白与常见分隔符切开，保留词内的撇号。 */
export function localizedTokens(query: string): string[] {
  return normalizeSearchText(query)
    .split(/[\s/_+,，、・·:：;；!?！？()（）"“”「」]+/)
    .map((token) => token.replace(/^[.'’-]+|[.'’-]+$/g, ''))
    .filter(Boolean);
}

/** 拉丁词按词首匹配，三个字母以上允许前缀；中日文按包含匹配。 */
export function localizedTokenPattern(token: string): string {
  const escaped = escapeRegExp(token);
  if (!LATIN_TOKEN_RE.test(token)) return escaped;
  const start = `(?<![a-z0-9])${escaped}`;
  return token.length >= 3 ? `${start}[a-z0-9]*` : `${start}(?![a-z0-9])`;
}

function localizedMatch(source: string, query: string): boolean {
  const tokens = localizedTokens(query);
  if (!source || tokens.length === 0) return false;
  return tokens.every((token) =>
    LATIN_TOKEN_RE.test(token) ? new RegExp(localizedTokenPattern(token)).test(source) : source.includes(token),
  );
}

export function localizedTextMatches(text: string, query: string, locale: Locale = 'zh'): boolean {
  if (locale === 'zh') return textMatchesQuery(text, query);
  const source = normalizeSearchText(text);
  return expandSearchQuery(query, locale).some((variant) => localizedMatch(source, variant));
}

/** 3 = 标题，2 = 摘要/标签，1 = 正文/文件名，0 = 未命中 */
export function matchRank(fields: SearchFieldSet, query: string, locale: Locale = 'zh'): number {
  if (locale !== 'zh') {
    const variants = expandSearchQuery(query, locale);
    const hit = (text: string) => {
      const source = normalizeSearchText(text);
      return variants.some((variant) => localizedMatch(source, variant));
    };
    if (hit(fields.title)) return 3;
    if (hit(fields.summary)) return 2;
    if (hit(fields.rest) || hit(`${fields.title} ${fields.summary} ${fields.rest}`)) return 1;
    return 0;
  }
  if (textMatchesQuery(fields.title, query)) return 3;
  if (textMatchesQuery(fields.summary, query)) return 2;
  if (textMatchesQuery(fields.rest, query)) return 1;
  return 0;
}

export function articleSearchFields(article: Article, locale: Locale = 'zh'): SearchFieldSet {
  const labels = [CATEGORY_LABELS[article.category]];
  if (locale !== 'zh') labels.push(CATEGORY_I18N[locale][article.category]);
  const tags = [...(article.focus_tags ?? []), ...labels].join(' ');
  const points = (article.key_points ?? [])
    .map((point) => `${point.title} ${point.summary}`)
    .join(' ');
  return {
    title: article.title ?? '',
    summary: `${article.introduction ?? ''} ${tags} ${points}`.trim(),
    rest: `${article.source_name ?? ''} ${article.id ?? ''} ${article.original_url ?? ''}`.trim(),
  };
}

export function skillSearchFields(skill: Skill, locale: Locale = 'zh'): SearchFieldSet {
  const stage =
    locale === 'zh'
      ? SKILL_CATEGORY_LABELS[skill.category]
      : `${SKILL_CATEGORY_LABELS[skill.category]} ${STAGE_I18N[locale][skill.category]}`;
  return {
    title: skill.name ?? '',
    summary: `${skill.introduction ?? ''} ${stage}`.trim(),
    rest: `${skill.id ?? ''} ${skill.file_path ?? ''} ${skill.package_path ?? ''}`.trim(),
  };
}

/** 优先取与界面语言一致的摘要，没有时回退原文。 */
export function preferredArticleSummary(article: Article, locale: Locale = 'zh'): string {
  if (locale !== 'zh') {
    const fits = (text: string | undefined) =>
      Boolean(text?.trim()) && (locale === 'ja' ? hasKana(text ?? '') : !hasCjk(text ?? ''));
    if (fits(article.introduction)) return article.introduction;
    const point = (article.key_points ?? []).find((item) => fits(item.summary));
    return point?.summary?.trim() || article.introduction;
  }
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
