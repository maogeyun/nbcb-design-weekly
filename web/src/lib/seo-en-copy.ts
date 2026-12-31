import { DEFAULT_EN_OVERLAY } from '@/lib/i18n/default-en-overlay';
import { localizeArticle, localizeIssue, localizeSkill } from '@/lib/i18n/overlay';
import { formatIssueLabel } from '@/lib/v2-content';
import type { Article, Skill, WeeklyIssue } from '@/types';

function overlayText(table: Record<string, Record<string, unknown>>, id: string, key: string): string | null {
  const value = table[id]?.[key];
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export function englishArticleTitle(article: Article | null | undefined, fallback = 'Article'): string {
  if (!article) return fallback;
  return overlayText(DEFAULT_EN_OVERLAY.articles, article.id, 'title') ?? localizeArticle(article, DEFAULT_EN_OVERLAY).title ?? fallback;
}

export function englishArticleDescription(article: Article | null | undefined): string | undefined {
  if (!article) return undefined;
  return overlayText(DEFAULT_EN_OVERLAY.articles, article.id, 'introduction') ?? article.introduction;
}

export function englishSkillTitle(skill: Skill | null | undefined, fallback = 'Skill'): string {
  if (!skill) return fallback;
  return overlayText(DEFAULT_EN_OVERLAY.skills, skill.id, 'name') ?? localizeSkill(skill, DEFAULT_EN_OVERLAY).name ?? fallback;
}

export function englishSkillDescription(skill: Skill | null | undefined): string | undefined {
  if (!skill) return undefined;
  return overlayText(DEFAULT_EN_OVERLAY.skills, skill.id, 'introduction') ?? skill.introduction;
}

export function englishIssueTitle(issue: WeeklyIssue | null | undefined, fallback = 'Issue'): string {
  if (!issue) return fallback;
  return formatIssueLabel(localizeIssue(issue, DEFAULT_EN_OVERLAY), 'en');
}

export function englishIssueDescription(issue: WeeklyIssue | null | undefined): string | undefined {
  if (!issue) return undefined;
  const localized = localizeIssue(issue, DEFAULT_EN_OVERLAY);
  return localized.cover_summary ?? localized.title;
}
