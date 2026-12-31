import type {
  ArticleInfographic,
  ArticleInfographicArchitecture,
  ArticleInfographicChecklist,
  ArticleInfographicCompare,
  ArticleInfographicFlow,
  ArticleKeyPoint,
  ReadingTheme,
} from '@/types';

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

function sanitizeOptionalCaption(value: unknown): string | undefined {
  const caption = asTrimmedString(value);
  return caption || undefined;
}

function sanitizeTitledDescList(
  input: unknown,
  min: number,
  max: number,
  descOptional = false,
): Array<{ title: string; desc: string }> | undefined {
  if (!Array.isArray(input)) return undefined;
  const items: Array<{ title: string; desc: string }> = [];
  for (const item of input) {
    if (!item || typeof item !== 'object') continue;
    const record = item as { title?: unknown; desc?: unknown };
    const title = asTrimmedString(record.title);
    const desc = asTrimmedString(record.desc);
    if (!title || (!desc && !descOptional)) continue;
    items.push({ title, desc });
    if (items.length >= max) break;
  }
  return items.length >= min ? items : undefined;
}

function sanitizeStringList(
  input: unknown,
  min: number,
  max: number,
): string[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const items: string[] = [];
  for (const item of input) {
    const text = asTrimmedString(item);
    if (!text) continue;
    items.push(text);
    if (items.length >= max) break;
  }
  return items.length >= min ? items : undefined;
}

function sanitizeCompareSide(
  input: unknown,
): { title: string; items: string[] } | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const record = input as { title?: unknown; items?: unknown };
  const title = asTrimmedString(record.title);
  const items = sanitizeStringList(record.items, 3, 4);
  if (!title || !items) return undefined;
  return { title, items };
}

function sanitizeArchitectureLayers(
  input: unknown,
  minBlocks = 2,
): ArticleInfographicArchitecture['layers'] | undefined {
  if (!Array.isArray(input)) return undefined;
  const layers: ArticleInfographicArchitecture['layers'] = [];
  for (const item of input) {
    if (!item || typeof item !== 'object') continue;
    const record = item as { name?: unknown; blocks?: unknown };
    const name = asTrimmedString(record.name);
    if (!name || !Array.isArray(record.blocks)) continue;
    const blocks: Array<{ name: string; note?: string }> = [];
    for (const block of record.blocks) {
      if (!block || typeof block !== 'object') continue;
      const blockRecord = block as { name?: unknown; note?: unknown };
      const blockName = asTrimmedString(blockRecord.name);
      if (!blockName) continue;
      const note = asTrimmedString(blockRecord.note);
      blocks.push(note ? { name: blockName, note } : { name: blockName });
      if (blocks.length >= 4) break;
    }
    if (blocks.length < minBlocks) continue;
    layers.push({ name, blocks });
    if (layers.length >= 4) break;
  }
  return layers.length >= 3 ? layers : undefined;
}

export function sanitizeInfographic(
  input: unknown,
): ArticleInfographic | undefined {
  const verbatim = (input as { verbatim?: unknown } | null)?.verbatim === true;
  const infographic = sanitizeInfographicBody(input, verbatim);
  return infographic && verbatim ? { ...infographic, verbatim: true } : infographic;
}

function sanitizeInfographicBody(
  input: unknown,
  verbatim: boolean,
): ArticleInfographic | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const record = input as {
    type?: unknown;
    title?: unknown;
    caption?: unknown;
    steps?: unknown;
    left?: unknown;
    right?: unknown;
    items?: unknown;
    layers?: unknown;
  };
  const title = asTrimmedString(record.title);
  if (!title) return undefined;
  const caption = sanitizeOptionalCaption(record.caption);
  const type = asTrimmedString(record.type);

  switch (type) {
    case 'flow': {
      const steps = sanitizeTitledDescList(record.steps, 3, 4, verbatim);
      if (!steps) return undefined;
      const infographic: ArticleInfographicFlow = { type: 'flow', title, steps };
      if (caption) infographic.caption = caption;
      return infographic;
    }
    case 'compare': {
      const left = sanitizeCompareSide(record.left);
      const right = sanitizeCompareSide(record.right);
      if (!left || !right) return undefined;
      const infographic: ArticleInfographicCompare = {
        type: 'compare',
        title,
        left,
        right,
      };
      if (caption) infographic.caption = caption;
      return infographic;
    }
    case 'checklist': {
      const items = sanitizeTitledDescList(record.items, 4, verbatim ? 5 : 4, verbatim);
      if (!items) return undefined;
      const infographic: ArticleInfographicChecklist = {
        type: 'checklist',
        title,
        items,
      };
      if (caption) infographic.caption = caption;
      return infographic;
    }
    case 'architecture': {
      const layers = sanitizeArchitectureLayers(record.layers, verbatim ? 1 : 2);
      if (!layers) return undefined;
      const infographic: ArticleInfographicArchitecture = {
        type: 'architecture',
        title,
        layers,
      };
      if (caption) infographic.caption = caption;
      return infographic;
    }
    default:
      return undefined;
  }
}

export function sanitizeUedTakeaway(input: unknown): string | undefined {
  const text = asTrimmedString(input);
  return text || undefined;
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
