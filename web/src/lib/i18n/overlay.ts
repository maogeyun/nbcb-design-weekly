/**
 * Wave 2 正文译文的覆盖协议。
 *
 * 文件：/static-data/i18n/{en,ja}/{issues,articles,skills}.json
 * 结构：{ "data": { "<id>": { <字段>: <译文> } } }
 *
 * 只覆盖原数据里已有的文本字段；缺失、空串、类型不符的字段逐个回退中文。
 * 数组按下标合并。标识、链接、枚举、日期等结构字段不可覆盖。
 */
import type { Article, BannerConfig, Skill, WeeklyIssue } from '@/types';
import type { Locale, OverlayLocale } from './locale';

export const OVERLAY_COLLECTIONS = ['issues', 'articles', 'skills'] as const;
export type OverlayCollection = (typeof OVERLAY_COLLECTIONS)[number];

export type DeepPartial<T> = T extends (infer U)[]
  ? (DeepPartial<U> | null)[]
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

export interface CoverCopyOverlay {
  headline?: { lead?: string; turn?: string };
  themes?: Record<string, string>;
}

export type IssueOverlay = DeepPartial<WeeklyIssue> & { cover_copy?: CoverCopyOverlay };
export type ArticleOverlay = DeepPartial<Article>;
export type SkillOverlay = DeepPartial<Pick<Skill, 'name' | 'introduction'>>;

export type OverlayTable = Record<string, Record<string, unknown>>;

export interface LocaleOverlay {
  issues: OverlayTable;
  articles: OverlayTable;
  skills: OverlayTable;
}

export const EMPTY_OVERLAY: LocaleOverlay = { issues: {}, articles: {}, skills: {} };

const LOCKED_KEYS = new Set([
  'id',
  'code',
  'number',
  'type',
  'status',
  'category',
  'language',
  'href',
  'url',
  'motif',
  'logo',
  'highlight_path',
  'swatches',
  'banner_template',
  'badgeVariant',
  'stored_name',
  'mime_type',
  'content',
  'original_name',
  'articles',
  'preview_articles',
  /** 信息图是否按原稿逐字保留的结构标记，不可被译文改写 */
  'verbatim',
]);

function isLocked(key: string): boolean {
  return LOCKED_KEYS.has(key) || /(?:_id|_ids|_url|_path|_at|_date|_status)$/.test(key);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const filled = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

/** 字段级合并。没有任何改动时返回原引用。 */
export function mergeOverlay<T>(base: T, overlay: unknown): T {
  if (overlay == null || base == null) return base;
  if (typeof base === 'string') return (filled(overlay) ? overlay : base) as T;
  if (Array.isArray(base)) {
    if (!Array.isArray(overlay)) return base;
    let changed = false;
    const next = base.map((item, index) => {
      const merged = mergeOverlay(item, overlay[index]);
      if (merged !== item) changed = true;
      return merged;
    });
    return (changed ? next : base) as T;
  }
  if (isRecord(base) && isRecord(overlay)) {
    const source: Record<string, unknown> = base;
    let next: Record<string, unknown> | null = null;
    for (const key of Object.keys(overlay)) {
      if (isLocked(key) || !Object.prototype.hasOwnProperty.call(source, key)) continue;
      const merged = mergeOverlay(source[key], overlay[key]);
      if (merged !== source[key]) {
        next ??= { ...source };
        next[key] = merged;
      }
    }
    return (next ?? base) as T;
  }
  return base;
}

export function overlayUrl(locale: OverlayLocale, collection: OverlayCollection): string {
  return `/static-data/i18n/${locale}/${collection}.json`;
}

export function overlayKey(locale: OverlayLocale, collection: OverlayCollection): string {
  return `${locale}/${collection}`;
}

type FetchLike = (url: string) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

export interface OverlayLoader {
  load: (locale: Locale, collection: OverlayCollection) => Promise<OverlayTable>;
  loadAll: (locale: Locale, collections?: readonly OverlayCollection[]) => Promise<LocaleOverlay>;
  /** 声明构建产物里存在的覆盖文件，未声明的文件不发请求。null 表示不限制。 */
  setAvailable: (keys: readonly string[] | null) => void;
}

export function createOverlayLoader(fetcher: FetchLike, available: readonly string[] | null = null): OverlayLoader {
  const cache = new Map<string, Promise<OverlayTable>>();
  let allowed = available ? new Set(available) : null;

  const load = (locale: Locale, collection: OverlayCollection): Promise<OverlayTable> => {
    if (locale === 'zh') return Promise.resolve({});
    const key = overlayKey(locale, collection);
    if (allowed && !allowed.has(key)) return Promise.resolve({});
    const hit = cache.get(key);
    if (hit) return hit;
    const pending = (async () => {
      try {
        const res = await fetcher(overlayUrl(locale, collection));
        if (!res.ok) return {};
        const json = await res.json();
        return isRecord(json) && isRecord(json.data) ? (json.data as OverlayTable) : {};
      } catch {
        return {};
      }
    })();
    cache.set(key, pending);
    return pending;
  };

  return {
    load,
    async loadAll(locale, collections = OVERLAY_COLLECTIONS) {
      if (locale === 'zh') return EMPTY_OVERLAY;
      const entries = await Promise.all(collections.map(async (c) => [c, await load(locale, c)] as const));
      const result = { ...EMPTY_OVERLAY, ...Object.fromEntries(entries) } as LocaleOverlay;
      return entries.every(([, table]) => Object.keys(table).length === 0) ? EMPTY_OVERLAY : result;
    },
    setAvailable(keys) {
      allowed = keys ? new Set(keys) : null;
    },
  };
}

/** 浏览器端共用的加载器，默认不请求任何文件，由 I18nProvider 注入可用清单。 */
export const overlayLoader = createOverlayLoader((url) => fetch(url), []);

function entry(table: OverlayTable, id: string): Record<string, unknown> | undefined {
  return Object.prototype.hasOwnProperty.call(table, id) && isRecord(table[id]) ? table[id] : undefined;
}

/** 覆盖后挂在期次上的附加译文，只存在于运行时。 */
export interface IssueOverlayExtras {
  cover_copy?: CoverCopyOverlay;
  banner_overlay?: DeepPartial<BannerConfig>;
}

export function localizeArticle<T extends Article>(article: T, overlay: LocaleOverlay): T {
  return mergeOverlay(article, entry(overlay.articles, article.id));
}

export function localizeArticles<T extends Article>(articles: T[], overlay: LocaleOverlay): T[] {
  if (overlay === EMPTY_OVERLAY) return articles;
  return articles.map((article) => localizeArticle(article, overlay));
}

export function localizeSkill<T extends Skill>(skill: T, overlay: LocaleOverlay): T {
  const patch = entry(overlay.skills, skill.id);
  if (!patch) return skill;
  return mergeOverlay(skill, { name: patch.name, introduction: patch.introduction });
}

export function localizeSkills<T extends Skill>(skills: T[], overlay: LocaleOverlay): T[] {
  if (overlay === EMPTY_OVERLAY) return skills;
  return skills.map((skill) => localizeSkill(skill, overlay));
}

export function localizeIssue<T extends WeeklyIssue & { articles?: Article[]; preview_articles?: Article[] }>(
  issue: T,
  overlay: LocaleOverlay,
): T {
  if (overlay === EMPTY_OVERLAY) return issue;
  const { cover_copy, banner_config, ...patch } = entry(overlay.issues, issue.id) ?? {};
  const merged = mergeOverlay(issue, patch);
  const extras: IssueOverlayExtras & { articles?: Article[]; preview_articles?: Article[] } = {};
  if (isRecord(cover_copy)) extras.cover_copy = cover_copy as CoverCopyOverlay;
  if (isRecord(banner_config)) extras.banner_overlay = banner_config as DeepPartial<BannerConfig>;
  if (issue.articles) extras.articles = localizeArticles(issue.articles, overlay);
  if (issue.preview_articles) extras.preview_articles = localizeArticles(issue.preview_articles, overlay);
  return { ...merged, ...extras };
}

export function localizeIssues<T extends WeeklyIssue>(issues: T[], overlay: LocaleOverlay): T[] {
  if (overlay === EMPTY_OVERLAY) return issues;
  return issues.map((issue) => localizeIssue(issue, overlay));
}
