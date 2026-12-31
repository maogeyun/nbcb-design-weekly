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

export function searchPublishedArticles(index: SearchIndex, query: string): SearchHit[] {
  const q = query.trim();
  if (!q) return [];

  return index.articles
    .map((hit, indexInList) => ({
      hit,
      rank: matchRank(articleSearchFields(hit.article), q),
      indexInList,
    }))
    .filter((item) => item.rank > 0)
    .sort((a, b) => compareRankThenIndex(a.rank, b.rank, a.indexInList, b.indexInList))
    .map((item) => item.hit);
}

export async function loadPublicSearchIndex(): Promise<SearchIndex> {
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

export async function searchPublicContent(query: string): Promise<SearchResults> {
  const index = await loadPublicSearchIndex();
  return {
    articles: searchPublishedArticles(index, query),
    skills: filterSkillsByKeyword(index.skills, query),
  };
}

export function previewPublicContent(
  index: SearchIndex,
  query: string,
  articleLimit = 4,
  skillLimit = 4,
): SearchResults {
  return {
    articles: searchPublishedArticles(index, query).slice(0, articleLimit),
    skills: filterSkillsByKeyword(index.skills, query).slice(0, skillLimit),
  };
}
