import { resolveSpecialChapters } from '@/lib/banner-core.mjs';
import { CATEGORY_I18N } from '@/lib/i18n/enums';
import type { Locale } from '@/lib/i18n/locale';
import { getI18n } from '@/lib/i18n/translate';
import type { IssueOverlayExtras } from '@/lib/i18n/overlay';
import { isSpecialIssue, resolveCoverHeadline } from '@/lib/v3-editorial';
import type { Article, IssueHomePreview, Skill, WeeklyIssue } from '@/types';
import { SHARE_POSTER_COPY } from './copy';
import { firstParagraph, pad2, pad3, posterDate, toPlainText } from './plain';
import type { ArticlePosterModel, IssuePosterModel, SkillPosterModel } from './types';

type IssueLike = WeeklyIssue &
  IssueOverlayExtras & {
    article_count?: number;
    articles?: Article[];
  };

function posterYear(issue: Pick<WeeklyIssue, 'publish_date' | 'banner_config'>): string {
  return String(issue.banner_config?.year ?? issue.publish_date.slice(0, 4));
}

function isNewYearSpecial(issue: IssueLike): boolean {
  if (!isSpecialIssue(issue)) return false;
  const blob = `${issue.special_badge ?? ''} ${issue.title ?? ''} ${issue.banner_config?.year ?? ''}`;
  return /跨年|new year|新春|年越し|2027/i.test(blob);
}

function splitHeadline(lead: string, turn: string): { lead: string; turn: string } {
  const first = lead.trim();
  const second = turn.trim();
  if (first && second) return { lead: first, turn: second };
  const source = first || second;
  if (!source) return { lead: '', turn: '' };
  const marked = source.split(/\n/).map((part) => part.trim()).filter(Boolean);
  if (marked.length >= 2) return { lead: marked[0], turn: marked.slice(1).join(' ') };
  const punct = source.search(/[,;，；]/);
  if (punct >= 2 && punct < source.length - 2) {
    return { lead: source.slice(0, punct + 1).trim(), turn: source.slice(punct + 1).trim() };
  }
  const words = source.split(' ');
  if (words.length > 1) {
    const cut = Math.ceil(words.length / 2);
    return { lead: words.slice(0, cut).join(' '), turn: words.slice(cut).join(' ') };
  }
  return { lead: source, turn: '' };
}

export function mapIssuePoster(
  issue: IssueLike,
  articles: Article[],
  locale: Locale,
  shareUrl: string,
): IssuePosterModel {
  const copy = SHARE_POSTER_COPY[locale];
  const special = isSpecialIssue(issue);
  const year = posterYear(issue);
  const count = issue.article_count ?? issue.article_ids.length;
  const chapters = resolveSpecialChapters(issue).length;
  const resolved = resolveCoverHeadline(issue, articles, locale);
  const headline = splitHeadline(resolved.lead, resolved.turn);
  if (!headline.lead) throw new Error('missing-title');
  const meta = [`${count} ${count === 1 ? 'ESSAY' : 'ESSAYS'}`];
  if (chapters > 0) meta.push(`${chapters} ${chapters === 1 ? 'CHAPTER' : 'CHAPTERS'}`);
  meta.push('ZH · EN · JA');
  return {
    kind: 'issue',
    locale,
    fileId: issue.id,
    shareUrl,
    spine: special ? 'SP' : 'V3',
    header: special
      ? `${year} / ${isNewYearSpecial(issue) ? 'NEW YEAR SPECIAL' : 'SPECIAL EDITION'}`
      : `${year} / ISSUE ${pad2(issue.issue_number)}`,
    plate: '01',
    index: special ? 'SP' : pad2(issue.issue_number),
    meta: meta.slice(0, 3),
    badge: special
      ? `${isNewYearSpecial(issue) ? copy.special : locale === 'zh' ? '特刊' : locale === 'ja' ? '特集' : 'SPECIAL EDITION'}   ·   ${posterDate(issue.publish_date)}`
      : `${copy.issue(issue.issue_number)}   ·   ${posterDate(issue.publish_date)}`,
    altTitle: headline.turn ? `${headline.lead} ${headline.turn}` : headline.lead,
    lead: headline.lead,
    turn: headline.turn,
    excerpt: firstParagraph(issue.cover_summary),
  };
}

export function mapArticlePoster(
  article: Article,
  originalTitle: string,
  issue: IssueLike,
  locale: Locale,
  shareUrl: string,
  fallbackOrder: number,
): ArticlePosterModel {
  const title = toPlainText(article.title);
  if (!title) throw new Error('missing-title');
  const special = isSpecialIssue(issue);
  const year = posterYear(issue);
  const order = article.sort_order && article.sort_order > 0 ? article.sort_order : fallbackOrder;
  const i18n = getI18n(locale);
  const date = posterDate(article.published_at);
  const sourceName = article.source_name?.trim();
  const original = toPlainText(originalTitle);
  return {
    kind: 'article',
    locale,
    fileId: article.id,
    shareUrl,
    spine: special ? 'SP' : 'V3',
    header: special ? `${year} / SPECIAL EDITION` : `${year} / ISSUE ${pad2(issue.issue_number)}`,
    plate: '02',
    index: order > 0 ? pad2(order) : pad2(issue.issue_number),
    meta: [
      special ? 'SPECIAL ISSUE' : `ISSUE ${pad2(issue.issue_number)}`,
      CATEGORY_I18N.en[article.category].toUpperCase(),
      date,
    ].filter(Boolean),
    badge: i18n.category(article.category),
    altTitle: title,
    title,
    originalTitle: original && original !== title ? original : undefined,
    excerpt: toPlainText(article.introduction),
    source: sourceName ? SHARE_POSTER_COPY[locale].source(sourceName) : undefined,
    date: date || undefined,
  };
}

export function mapSkillPoster(
  skill: Skill,
  locale: Locale,
  shareUrl: string,
  skillNumber: number,
  skillCount: number,
): SkillPosterModel {
  const title = toPlainText(skill.name);
  if (!title) throw new Error('missing-title');
  const i18n = getI18n(locale);
  const code = pad3(skillNumber);
  return {
    kind: 'skill',
    locale,
    fileId: skill.id,
    shareUrl,
    spine: 'V3',
    header: 'SKILL ARCHIVE',
    plate: '03',
    index: code,
    meta: ['SKILL ARCHIVE', `${skillCount} SKILLS`, 'ZH · EN · JA'],
    badge: `SKILL ${code} · ${i18n.stage(skill.category)}`,
    altTitle: title,
    title,
    excerpt: toPlainText(skill.introduction),
  };
}

export function homePreviewArticles(issue: IssueHomePreview): Article[] {
  return issue.articles && issue.articles.length > 0 ? issue.articles : issue.preview_articles ?? [];
}
