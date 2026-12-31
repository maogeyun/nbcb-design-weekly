import type { Article, ArticleInfographic, Skill, WeeklyIssue } from '@/types';
import { CATEGORY_LABELS } from '@/lib/constants';
import type { SpineBadgeVariant } from '@/lib/spine-badge';
import {
  pickHomeSkillChips,
  resolveFeaturedArticles,
  resolveInfographic,
  resolveReadingThemes,
} from '@/lib/v2-content';

export interface ShellIssue {
  id: string;
  number: number;
  year: string;
  special?: boolean;
  badgeVariant?: SpineBadgeVariant;
}

export interface ShellStats {
  latest: ShellIssue | null;
  issues: ShellIssue[];
  issueCount: number;
  articleCount: number;
  skillCount: number;
}

export const INFOGRAPHIC_LABELS: Record<ArticleInfographic['type'], string> = {
  flow: '流程拆解',
  compare: '方案对比',
  checklist: '实践清单',
  architecture: '分层架构',
};

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** 技能编号取技能库中的固定顺序，各页面保持一致。 */
export function skillCode(index: number): string {
  return `S-${String(index + 1).padStart(3, '0')}`;
}

export function buildSkillCodes(skills: Pick<Skill, 'id'>[]): Record<string, string> {
  return Object.fromEntries(skills.map((skill, index) => [skill.id, skillCode(index)]));
}

export function issueYear(issue: Pick<WeeklyIssue, 'publish_date'>): string {
  return issue.publish_date.slice(0, 4);
}

export interface CoverHeadline {
  lead: string;
  turn: string;
}

interface CoverCopy {
  headline: CoverHeadline;
  themes?: Record<string, string>;
}

/** 期次专用封面短句。store.json 没有该字段，按期次 id 在前台维护。 */
const COVER_COPY: Record<string, CoverCopy> = {
  'issue-1': { headline: { lead: '设计系统往前走，', turn: 'AI 改写工作流。' } },
  'issue-2': { headline: { lead: 'AI 重塑设计，', turn: '设计也重塑 AI。' } },
  'issue-3': { headline: { lead: '把感觉说清楚，', turn: '让 AI 成为搭子。' } },
  'issue-4': { headline: { lead: '少画一张界面，', turn: '多定一条规则。' } },
  'issue-5': { headline: { lead: '从系统债务，', turn: '讲到轻轻一推。' } },
  'issue-6': {
    headline: { lead: '省下的时间，', turn: '把判断往后推。' },
    themes: {
      'art-c489': '智能 UI：让界面随问题生成',
      'art-c490': '设计审核：把重复核对交给工作流',
      'art-c491': '摩擦设计：在确认之前停一停',
    },
  },
  'issue-7': {
    headline: { lead: '好做的界面越来越多，', turn: '难外包的是判断。' },
  },
};

const FALLBACK_HEADLINE: CoverHeadline = { lead: '本周精选', turn: '设计与 AI 判断力' };
const HEADLINE_MAX = 22;

function cleanTitle(title: string): string {
  return title.replace(/[\u200b-\u200d\ufeff]/g, '').trim();
}

function splitHeadline(text: string): CoverHeadline | null {
  const value = cleanTitle(text).replace(/[。！!？?]+$/, '');
  if (!value || value.length > HEADLINE_MAX) return null;

  const marks = [...value.matchAll(/[，,：:！!？?；;]|——|与|和/g)]
    .map((match) => ({ index: match.index ?? 0, mark: match[0] }))
    .filter(({ index }) => index >= 2 && index <= value.length - 3);
  if (marks.length > 0) {
    const middle = value.length / 2;
    const best = marks.reduce((a, b) =>
      Math.abs(b.index - middle) < Math.abs(a.index - middle) ? b : a,
    );
    if (best.mark === '与' || best.mark === '和') {
      return { lead: value.slice(0, best.index).trim(), turn: value.slice(best.index).trim() };
    }
    return {
      lead: value.slice(0, best.index + best.mark.length).trim(),
      turn: value.slice(best.index + best.mark.length).trim(),
    };
  }

  const words = value.split(' ');
  if (words.length > 1 && !/[\u4e00-\u9fff]/.test(value)) {
    const cut = Math.ceil(words.length / 2);
    return { lead: words.slice(0, cut).join(' '), turn: words.slice(cut).join(' ') };
  }
  return null;
}

/** 双色封面标题：专用短句 → 主推文章核心句 → 通用短句。 */
export function resolveCoverHeadline(
  issue: Pick<WeeklyIssue, 'id' | 'featured_article_ids'>,
  articles: Article[],
): CoverHeadline {
  const copy = COVER_COPY[issue.id];
  if (copy) return copy.headline;
  const lead = resolveFeaturedArticles(issue, articles)[0];
  if (!lead) return FALLBACK_HEADLINE;
  const core = resolveInfographic(lead)?.title ?? '';
  const split = splitHeadline(core) ?? splitHeadline(lead.title);
  if (split) return split;
  const point = lead.key_points?.[0]?.title?.trim();
  return core && point && core.length <= HEADLINE_MAX
    ? { lead: core, turn: point }
    : FALLBACK_HEADLINE;
}

/** 单行封面短句，去掉句末标点。 */
export function coverPhrase(headline: CoverHeadline): string {
  const gap = /[\u4e00-\u9fff，：；！？—]$/.test(headline.lead) ? '' : ' ';
  return `${headline.lead}${gap}${headline.turn}`.replace(/[。！!？?]+$/, '');
}

export function resolveStoredCoverPhrase(issueId: string): string | null {
  const copy = COVER_COPY[issueId];
  return copy ? coverPhrase(copy.headline) : null;
}

export function isSpecialIssue(
  issue: Pick<WeeklyIssue, 'is_special'>,
): boolean {
  return issue.is_special === true;
}

export function specialBadgeLabel(
  issue: Pick<WeeklyIssue, 'is_special' | 'special_badge'>,
): string | null {
  if (!isSpecialIssue(issue)) return null;
  const badge = issue.special_badge?.trim();
  return badge || '跨年特刊';
}

/** 期次名：普通周刊为「2026 年第 N 期」，特刊用刊名。 */
export function formatIssueYearLabel(
  issue: Pick<WeeklyIssue, 'publish_date' | 'issue_number' | 'title' | 'is_special'>,
): string {
  if (isSpecialIssue(issue) && issue.title?.trim()) return issue.title.trim();
  return `${issueYear(issue)} 年第 ${issue.issue_number} 期`;
}

export function formatIssueNavLabel(
  issue: Pick<WeeklyIssue, 'publish_date' | 'issue_number' | 'title' | 'is_special' | 'special_badge'>,
): string {
  if (isSpecialIssue(issue)) {
    return specialBadgeLabel(issue) ?? formatIssueYearLabel(issue);
  }
  return `第 ${issue.issue_number} 期`;
}

export interface CoverTheme {
  title: string;
  meta: string;
  articleId: string;
}

/** 目录签每条都落到一篇文章；后台填写的主线按顺序对应重点精读。 */
export function resolveCoverThemes(
  issue: Pick<WeeklyIssue, 'id' | 'featured_article_ids' | 'reading_themes'>,
  articles: Article[],
): CoverTheme[] {
  const featured = resolveFeaturedArticles(issue, articles);
  const stored = resolveReadingThemes(issue);
  if (stored.length > 0) {
    const targets = [
      ...featured,
      ...articles.filter((article) => !featured.some((item) => item.id === article.id)),
    ];
    return stored.flatMap((theme, index) => {
      const target = targets[index];
      return target ? [{ title: theme.title, meta: theme.subtitle, articleId: target.id }] : [];
    });
  }
  return featured.map((article) => ({
    title: COVER_COPY[issue.id]?.themes?.[article.id] ?? cleanTitle(article.title),
    meta: `${CATEGORY_LABELS[article.category]} · ${article.published_at}`,
    articleId: article.id,
  }));
}

const HOME_INDEX_SKILLS = [
  'empathy-map',
  'jtbd',
  'affinity-diagram',
  'visual-acceptance-check',
  'usability-testing-five-users',
];

/** 后台标记的推荐技能优先；没有标记时取常用方法。 */
export function pickIndexSkills(skills: Skill[], limit = 5): Skill[] {
  if (skills.some((skill) => skill.featured)) return pickHomeSkillChips(skills, limit);
  const byId = new Map(skills.map((skill) => [skill.id, skill]));
  const picked = HOME_INDEX_SKILLS.map((id) => byId.get(id)).filter(
    (skill): skill is Skill => Boolean(skill),
  );
  const rest = skills.filter((skill) => !HOME_INDEX_SKILLS.includes(skill.id));
  return [...picked, ...rest].slice(0, limit);
}

export function resolveMiniFlow(article: Article): { steps: string[]; linked: boolean } {
  const info = resolveInfographic(article);
  if (info?.type === 'flow') {
    return { steps: info.steps.map((step) => step.title), linked: true };
  }
  if (info?.type === 'compare') {
    return { steps: [info.left.title, info.right.title], linked: true };
  }
  if (info?.type === 'architecture') {
    return { steps: info.layers.map((layer) => layer.name), linked: true };
  }
  return {
    steps: (article.focus_tags ?? []).map((tag) => tag.trim()).filter(Boolean).slice(0, 3),
    linked: false,
  };
}
