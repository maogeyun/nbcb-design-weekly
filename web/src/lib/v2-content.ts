import type {
  Article,
  ArticleKeyPoint,
  ReadingTheme,
  Skill,
  WeeklyIssue,
} from '@/types';

const FEATURED_LIMIT = 3;
const THEME_LIMIT = 3;
const KEY_POINT_LIMIT = 3;

export function resolveIssueArticles(issue: {
  articles?: Article[];
  preview_articles?: Article[];
}): Article[] {
  if (issue.articles && issue.articles.length > 0) {
    return issue.articles;
  }
  return issue.preview_articles ?? [];
}

export function resolveFeaturedArticles(
  issue: Pick<WeeklyIssue, 'featured_article_ids'>,
  articles: Article[],
): Article[] {
  const published = articles.filter((article) => article.status === 'published');
  const ids = (issue.featured_article_ids ?? [])
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, FEATURED_LIMIT);

  if (ids.length === 0) {
    return published.slice(0, FEATURED_LIMIT);
  }

  const byId = new Map(published.map((article) => [article.id, article]));
  const picked = ids
    .map((id) => byId.get(id))
    .filter((article): article is Article => Boolean(article));

  return picked.length > 0 ? picked : published.slice(0, FEATURED_LIMIT);
}

export function resolveReadingThemes(
  issue: Pick<WeeklyIssue, 'reading_themes'>,
): ReadingTheme[] {
  return (issue.reading_themes ?? [])
    .filter((theme) => theme.title?.trim() && theme.subtitle?.trim())
    .slice(0, THEME_LIMIT)
    .map((theme) => ({
      title: theme.title.trim(),
      subtitle: theme.subtitle.trim(),
    }));
}

export function resolveKeyPoints(article: Pick<Article, 'key_points'>): ArticleKeyPoint[] {
  return (article.key_points ?? [])
    .filter((point) => point.title?.trim() && point.summary?.trim())
    .slice(0, KEY_POINT_LIMIT)
    .map((point) => ({
      title: point.title.trim(),
      summary: point.summary.trim(),
    }));
}

export function resolveFocusTags(article: Pick<Article, 'focus_tags'>): string[] {
  return (article.focus_tags ?? []).map((tag) => tag.trim()).filter(Boolean);
}

export function resolveRelatedSkills(
  article: Pick<Article, 'related_skill_ids'>,
  skills: Skill[],
): Skill[] {
  const ids = (article.related_skill_ids ?? []).map((id) => id.trim()).filter(Boolean);
  if (ids.length === 0) return [];
  const byId = new Map(skills.map((skill) => [skill.id, skill]));
  return ids
    .map((id) => byId.get(id))
    .filter((skill): skill is Skill => Boolean(skill));
}

export interface MarkdownHeading {
  id: string;
  level: number;
  text: string;
}

function slugifyHeading(text: string, index: number): string {
  const slug = text
    .trim()
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fff]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug ? `section-${slug}` : `section-${index + 1}`;
}

export function extractSkillHeadings(markdown: string): MarkdownHeading[] {
  return extractMarkdownHeadings(markdown).filter(
    (heading) => heading.level === 2 || heading.level === 3,
  );
}

export function pickFeaturedSkills(skills: Skill[], limit = 3): Skill[] {
  const featured = skills.filter((skill) => skill.featured === true);
  if (featured.length >= limit) {
    return featured.slice(0, limit);
  }
  if (featured.length === 0) {
    return skills.slice(0, limit);
  }
  const featuredIds = new Set(featured.map((skill) => skill.id));
  const rest = skills.filter((skill) => !featuredIds.has(skill.id));
  return [...featured, ...rest].slice(0, limit);
}

export function extractMarkdownHeadings(markdown: string): MarkdownHeading[] {
  const headings: MarkdownHeading[] = [];
  const seen = new Map<string, number>();
  const lines = markdown.split(/\r?\n/);

  for (const line of lines) {
    const match = /^(#{1,3})\s+(.+?)\s*$/.exec(line);
    if (!match) continue;
    const text = match[2].replace(/#+\s*$/, '').trim();
    if (!text) continue;
    const base = slugifyHeading(text, headings.length);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    headings.push({
      id: count === 0 ? base : `${base}-${count + 1}`,
      level: match[1].length,
      text,
    });
  }

  return headings;
}

export function looksLikeMarkdown(text: string): boolean {
  return /(^|\n)\s{0,3}(#{1,6}\s|[-*+]\s|\d+\.\s|>\s|```)/.test(text);
}

export function estimateReadingMinutes(text: string): number {
  const length = text.replace(/\s+/g, '').length;
  return Math.max(1, Math.round(length / 400));
}

export function formatIssueLabel(issue: Pick<WeeklyIssue, 'title' | 'issue_number'>): string {
  return issue.title?.trim() || `第 ${issue.issue_number} 期`;
}

export function padIssueNumber(issueNumber: number): string {
  return String(issueNumber).padStart(2, '0');
}

export function pickHomeSkillChips(skills: Skill[], limit = 5): Skill[] {
  const featured = skills.filter((skill) => skill.featured);
  if (featured.length === 0) {
    return skills.slice(0, limit);
  }
  if (featured.length >= limit) {
    return featured.slice(0, limit);
  }
  const featuredIds = new Set(featured.map((skill) => skill.id));
  const rest = skills.filter((skill) => !featuredIds.has(skill.id));
  return [...featured, ...rest].slice(0, limit);
}
