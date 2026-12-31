import { getI18n } from '@/lib/i18n/translate';
import type { Locale } from '@/lib/i18n/locale';
import {
  hasKana,
  isLatinText,
  joinSentences,
  latinKeywords,
  lengthScale,
  readingMinutes,
  splitByDiscourseMarkers,
  splitSentences,
} from '@/lib/i18n/text';
import type {
  Article,
  ArticleCategory,
  ArticleInfographic,
  ArticleKeyPoint,
  ReadingTheme,
  Skill,
  SkillCategory,
  WeeklyIssue,
} from '@/types';
import { sanitizeInfographic, sanitizeUedTakeaway } from '@/lib/optional-fields';
import { CATEGORY_LABELS, CATEGORY_ORDER } from '@/lib/constants';
import { hasChineseText, textMatchesQuery } from '@/lib/search-match';

const FEATURED_LIMIT = 3;
const THEME_LIMIT = 3;
const KEY_POINT_LIMIT = 3;
const HOME_SUMMARY_MIN = 100;
const HOME_SUMMARY_MAX = 140;
const SUMMARY_PARAGRAPH_LIMIT = 4;

export interface ResolvedReadingTheme extends ReadingTheme {
  articleId?: string;
}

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

function articleThemeSubtitle(article: Article): string {
  const point = (article.key_points ?? []).find(
    (item) => item.title?.trim() || item.summary?.trim(),
  );
  if (point?.title?.trim() && point.summary?.trim()) {
    return `${article.title}：${point.title.trim()}`;
  }
  if (point?.summary?.trim()) {
    return `${article.title}：${point.summary.trim()}`;
  }
  return article.title;
}

export function deriveReadingThemesFromArticles(
  articles: Article[],
  locale: Locale = 'zh',
): ResolvedReadingTheme[] {
  const published = articles.filter((article) => article.status === 'published');
  const picked: Article[] = [];
  const used = new Set<string>();

  for (const category of CATEGORY_ORDER) {
    const match = published.find(
      (article) => article.category === category && !used.has(article.id),
    );
    if (!match) continue;
    picked.push(match);
    used.add(match.id);
    if (picked.length >= THEME_LIMIT) break;
  }

  for (const article of published) {
    if (picked.length >= THEME_LIMIT) break;
    if (used.has(article.id)) continue;
    picked.push(article);
    used.add(article.id);
  }

  return picked.map((article) => ({
    title: getI18n(locale).category(article.category as ArticleCategory),
    subtitle: articleThemeSubtitle(article),
    articleId: article.id,
  }));
}

export function resolveHomeReadingThemes(
  issue: Pick<WeeklyIssue, 'reading_themes'>,
  articles: Article[],
  locale: Locale = 'zh',
): ResolvedReadingTheme[] {
  const stored = resolveReadingThemes(issue);
  if (stored.length > 0) return stored;
  return deriveReadingThemesFromArticles(articles, locale);
}

export function truncateHomeSummary(
  raw: string,
  minLength = HOME_SUMMARY_MIN,
  maxLength = HOME_SUMMARY_MAX,
): string {
  const text = raw.replace(/\s+/g, ' ').trim();
  if (!text) return '';
  const scale = lengthScale(text);
  const min = minLength * scale;
  const max = maxLength * scale;
  if (text.length <= max) return text;

  const sentences = splitSentences(text);
  let acc = '';
  for (const sentence of sentences) {
    const next = acc ? joinSentences([acc, sentence], text) : sentence;
    if (next.length > max && acc.length >= min) {
      return acc;
    }
    acc = next;
    if (acc.length >= min && acc.length <= max) {
      return acc;
    }
    if (acc.length >= min) {
      return acc;
    }
  }
  return acc || text;
}

function groupSentencesIntoParagraphs(text: string): string[] {
  const sentences = splitSentences(text);
  if (sentences.length <= 1) return [text];
  const target = Math.min(
    SUMMARY_PARAGRAPH_LIMIT,
    Math.max(2, Math.ceil(sentences.length / 2)),
  );
  const size = Math.ceil(sentences.length / target);
  const paragraphs: string[] = [];
  for (let index = 0; index < sentences.length; index += size) {
    paragraphs.push(joinSentences(sentences.slice(index, index + size), text));
  }
  return paragraphs.slice(0, SUMMARY_PARAGRAPH_LIMIT);
}

export function splitCoverSummaryParagraphs(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const byBlank = trimmed
    .split(/\n\s*\n/)
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  if (byBlank.length >= 2) {
    if (byBlank.length <= SUMMARY_PARAGRAPH_LIMIT) return byBlank;
    return [
      ...byBlank.slice(0, SUMMARY_PARAGRAPH_LIMIT - 1),
      joinSentences(byBlank.slice(SUMMARY_PARAGRAPH_LIMIT - 1), trimmed),
    ];
  }

  const collapsed = trimmed.replace(/\s+/g, ' ').trim();
  const byMarker = splitByDiscourseMarkers(collapsed);
  if (byMarker.length >= 2) {
    if (byMarker.length <= SUMMARY_PARAGRAPH_LIMIT) return byMarker;
    return [
      ...byMarker.slice(0, SUMMARY_PARAGRAPH_LIMIT - 1),
      joinSentences(byMarker.slice(SUMMARY_PARAGRAPH_LIMIT - 1), collapsed),
    ];
  }

  if (collapsed.length > HOME_SUMMARY_MAX * lengthScale(collapsed)) {
    return groupSentencesIntoParagraphs(collapsed);
  }
  return [collapsed];
}

export function formatReadingTimeLabel(text: string, locale: Locale = 'zh'): string {
  return getI18n(locale).minutes(estimateReadingMinutes(text));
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

export function resolveInfographic(
  article: Pick<Article, 'infographic'>,
): ArticleInfographic | undefined {
  return sanitizeInfographic(article.infographic);
}

export function resolveUedTakeaway(
  article: Pick<Article, 'ued_takeaway'>,
): string | undefined {
  return sanitizeUedTakeaway(article.ued_takeaway);
}

const ARTICLE_SKILL_CATEGORY_MAP: Record<ArticleCategory, SkillCategory[]> = {
  ui_design: ['solution_design', 'design_acceptance', 'effect_validation'],
  design_experience: ['user_analysis', 'requirements_analysis'],
  ai_frontier: ['solution_design', 'requirements_analysis', 'effect_validation'],
};

function articleSkillHaystack(
  article: Pick<Article, 'title' | 'introduction' | 'focus_tags' | 'key_points' | 'category'>,
): string {
  const tags = (article.focus_tags ?? []).join(' ');
  const points = (article.key_points ?? [])
    .map((point) => `${point.title} ${point.summary}`)
    .join(' ');
  return `${article.title} ${article.introduction} ${tags} ${points} ${CATEGORY_LABELS[article.category]}`;
}

function scoreSkillForArticle(
  article: Pick<Article, 'title' | 'introduction' | 'focus_tags' | 'key_points' | 'category'>,
  skill: Skill,
): number {
  const haystack = articleSkillHaystack(article);
  let score = 0;
  if (textMatchesQuery(haystack, skill.name) || haystack.toLowerCase().includes(skill.name.toLowerCase())) {
    score += 40;
  }
  const idPhrase = skill.id.replace(/-/g, ' ');
  if (haystack.toLowerCase().includes(idPhrase) || haystack.toLowerCase().includes(skill.id)) {
    score += 24;
  }
  const preferred = ARTICLE_SKILL_CATEGORY_MAP[article.category] ?? [];
  const body = `${article.introduction} ${(article.focus_tags ?? []).join(' ')}`;
  if (isLatinText(body)) {
    const wanted = latinKeywords(body);
    let shared = 0;
    for (const word of latinKeywords(`${skill.name} ${skill.introduction}`)) {
      if (wanted.has(word)) shared += 1;
    }
    score += Math.min(shared, 6) * 6;
    if (isLatinText(skill.introduction)) score += 3;
    if (preferred.includes(skill.category)) score += 6;
    return score;
  }
  const japanese = hasKana(body);
  const skillTokens = `${skill.name} ${skill.introduction}`
    .split(japanese ? /[^\w\u3040-\u30ff\u4e00-\u9fff]+/ : /[^\w\u4e00-\u9fff]+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2);
  for (const token of skillTokens.slice(0, 16)) {
    if ((hasChineseText(token) || (japanese && hasKana(token))) && token.length >= 2 && haystack.includes(token)) {
      score += token.length >= 3 ? 10 : 4;
    }
  }
  const articleTokens =
    haystack.match(japanese ? /[\u30a1-\u30ff]{3,}|[\u4e00-\u9fff]{2,}/g : /[\u4e00-\u9fff]{2,}/g) ?? [];
  const seen = new Set<string>();
  for (const token of articleTokens) {
    if (seen.has(token) || token.length < 3) continue;
    seen.add(token);
    if (skill.name.includes(token) || skill.introduction.includes(token)) {
      score += 12;
    }
  }
  if (japanese ? hasKana(skill.introduction) : hasChineseText(skill.introduction)) score += 3;
  if (preferred.includes(skill.category)) score += 6;
  return score;
}

export function resolveRelatedSkills(
  article: Pick<
    Article,
    'related_skill_ids' | 'title' | 'introduction' | 'focus_tags' | 'key_points' | 'category'
  >,
  skills: Skill[],
  limit = 3,
): Skill[] {
  const ids = (article.related_skill_ids ?? []).map((id) => id.trim()).filter(Boolean);
  const byId = new Map(skills.map((skill) => [skill.id, skill]));
  const picked: Skill[] = [];
  const used = new Set<string>();

  for (const id of ids) {
    const skill = byId.get(id);
    if (!skill || used.has(skill.id)) continue;
    picked.push(skill);
    used.add(skill.id);
    if (picked.length >= limit) return picked;
  }

  const ranked = skills
    .filter((skill) => !used.has(skill.id))
    .map((skill, index) => ({
      skill,
      score: scoreSkillForArticle(article, skill),
      index,
    }))
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.index - b.index));

  for (const item of ranked) {
    if (picked.length >= limit) break;
    if (item.score <= 0 && picked.length >= 2) break;
    picked.push(item.skill);
    used.add(item.skill.id);
  }

  if (picked.length < 2) {
    const preferred = ARTICLE_SKILL_CATEGORY_MAP[article.category] ?? [];
    for (const skill of skills) {
      if (picked.length >= Math.min(limit, 3)) break;
      if (used.has(skill.id)) continue;
      if (preferred.length > 0 && !preferred.includes(skill.category)) continue;
      picked.push(skill);
      used.add(skill.id);
    }
  }

  return picked.slice(0, limit);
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
    .replace(/[^\w\u3041-\u3096\u30a1-\u30fa\u30fc\u4e00-\u9fff]+/g, '-')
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
  return readingMinutes(text);
}

export function formatIssueLabel(
  issue: Pick<WeeklyIssue, 'title' | 'issue_number'>,
  locale: Locale = 'zh',
): string {
  const i18n = getI18n(locale);
  const title = issue.title?.trim();
  return title ? i18n.issueText(title) : i18n.issue(issue.issue_number);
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
