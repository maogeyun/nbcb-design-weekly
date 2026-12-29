import type { ArticleKeyPoint, ReadingTheme } from '@/types';

export const READING_THEME_LIMIT = 3;
export const FEATURED_ARTICLE_LIMIT = 3;
export const KEY_POINT_LIMIT = 3;

function asTrimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function sanitizeReadingThemes(
  input: unknown,
): ReadingTheme[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const themes: ReadingTheme[] = [];
  for (const item of input) {
    if (!item || typeof item !== 'object') continue;
    const record = item as { title?: unknown; subtitle?: unknown };
    const title = asTrimmedString(record.title);
    const subtitle = asTrimmedString(record.subtitle);
    if (!title || !subtitle) continue;
    themes.push({ title, subtitle });
    if (themes.length >= READING_THEME_LIMIT) break;
  }
  return themes.length > 0 ? themes : undefined;
}

export function sanitizeIdList(
  input: unknown,
  allowedIds?: Iterable<string>,
  limit?: number,
): string[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const allowed = allowedIds ? new Set(allowedIds) : null;
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const item of input) {
    const id = asTrimmedString(item);
    if (!id || seen.has(id)) continue;
    if (allowed && !allowed.has(id)) continue;
    seen.add(id);
    ids.push(id);
    if (limit !== undefined && ids.length >= limit) break;
  }
  return ids.length > 0 ? ids : undefined;
}

export function sanitizeFeaturedArticleIds(
  input: unknown,
  articleIds: string[],
): string[] | undefined {
  return sanitizeIdList(input, articleIds, FEATURED_ARTICLE_LIMIT);
}

export function sanitizeFocusTags(input: unknown): string[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const item of input) {
    const tag = asTrimmedString(item);
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
  }
  return tags.length > 0 ? tags : undefined;
}

export function sanitizeKeyPoints(
  input: unknown,
): ArticleKeyPoint[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const points: ArticleKeyPoint[] = [];
  for (const item of input) {
    if (!item || typeof item !== 'object') continue;
    const record = item as { title?: unknown; summary?: unknown };
    const title = asTrimmedString(record.title);
    const summary = asTrimmedString(record.summary);
    if (!title || !summary) continue;
    points.push({ title, summary });
    if (points.length >= KEY_POINT_LIMIT) break;
  }
  return points.length > 0 ? points : undefined;
}

export function sanitizeRelatedSkillIds(
  input: unknown,
  skillIds: Iterable<string>,
): string[] | undefined {
  return sanitizeIdList(input, skillIds);
}

export function pruneFeaturedArticleIds(
  featuredIds: string[] | undefined,
  articleIds: string[],
): string[] | undefined {
  return sanitizeFeaturedArticleIds(featuredIds ?? [], articleIds);
}
