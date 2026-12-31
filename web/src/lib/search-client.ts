import type { Locale } from '@/lib/i18n/locale';
import { EMPTY_OVERLAY, localizeArticle, localizeSkills, overlayLoader, type LocaleOverlay } from '@/lib/i18n/overlay';
import type { Article, Skill } from '@/types';
import { filterSkillsByKeyword } from '@/lib/skill-utils';
import { isStaticExportMode } from '@/lib/public-data-client';
import {
  articleSearchFields,
  compareRankThenIndex,
  matchRank,
} from '@/lib/search-match';

export interface SearchHit {
  article: Article;
  issue_number: number;
  issue_id: string;
  /** 仅特刊文章带此字段 */
  special_badge?: string;
}

export interface SearchResults {
  articles: SearchHit[];
  skills: Skill[];
}

interface SearchIndex {
  articles: SearchHit[];
  skills: Skill[];
}

let cachedIndex: SearchIndex | null = null;
/** 按语言缓存套用译文后的索引。 */
const localizedIndexes = new Map<Locale, SearchIndex>();

export function localizeSearchIndex(index: SearchIndex, overlay: LocaleOverlay): SearchIndex {
  if (overlay === EMPTY_OVERLAY) return index;
  return {
    articles: index.articles.map((hit) => ({ ...hit, article: localizeArticle(hit.article, overlay) })),
    skills: localizeSkills(index.skills, overlay),
  };
}

export function searchPublishedArticles(index: SearchIndex, query: string, locale: Locale = 'zh'): SearchHit[] {
  const q = query.trim();
  if (!q) return [];

  return index.articles
    .map((hit, indexInList) => ({
      hit,
      rank: matchRank(articleSearchFields(hit.article, locale), q, locale),
      indexInList,
    }))
    .filter((item) => item.rank > 0)
    .sort((a, b) => compareRankThenIndex(a.rank, b.rank, a.indexInList, b.indexInList))
    .map((item) => item.hit);
}

export async function loadPublicSearchIndex(locale: Locale = 'zh'): Promise<SearchIndex> {
  if (locale === 'zh') return loadBaseSearchIndex();
  const cached = localizedIndexes.get(locale);
  if (cached) return cached;
  const [base, overlay] = await Promise.all([
    loadBaseSearchIndex(),
    overlayLoader.loadAll(locale, ['articles', 'skills']),
  ]);
  const localized = localizeSearchIndex(base, overlay);
  localizedIndexes.set(locale, localized);
  return localized;
}

async function loadBaseSearchIndex(): Promise<SearchIndex> {
  if (cachedIndex) return cachedIndex;

  if (isStaticExportMode()) {
    const res = await fetch('/static-data/search-index.json');
    if (!res.ok) {
      throw new Error('Failed to load search index');
    }
    cachedIndex = (await res.json()) as SearchIndex;
    return cachedIndex;
  }

  const res = await fetch('/api/search?q=');
  if (!res.ok) {
    throw new Error('Failed to load search index');
  }
  const json = await res.json();
  cachedIndex = (json.data ?? { articles: [], skills: [] }) as SearchIndex;
  return cachedIndex;
}

export async function searchPublicContent(query: string, locale: Locale = 'zh'): Promise<SearchResults> {
  const index = await loadPublicSearchIndex(locale);
  return {
    articles: searchPublishedArticles(index, query, locale),
    skills: filterSkillsByKeyword(index.skills, query, locale),
  };
}

export function previewPublicContent(
  index: SearchIndex,
  query: string,
  articleLimit = 4,
  skillLimit = 4,
  locale: Locale = 'zh',
): SearchResults {
  return {
    articles: searchPublishedArticles(index, query, locale).slice(0, articleLimit),
    skills: filterSkillsByKeyword(index.skills, query, locale).slice(0, skillLimit),
  };
}
