import type { ArticleCategory, ArticleInfographic, SkillCategory } from '@/types';
import { CATEGORY_LABELS, SKILL_CATEGORY_LABELS } from '@/lib/constants';
import type { Locale } from './locale';

type InfographicType = ArticleInfographic['type'];

export const CATEGORY_I18N: Record<Locale, Record<ArticleCategory, string>> = {
  zh: CATEGORY_LABELS,
  en: { ui_design: 'UI Design', design_experience: 'Design Practice', ai_frontier: 'AI Frontier' },
  ja: { ui_design: 'UIデザイン', design_experience: 'デザイン実践', ai_frontier: 'AI最前線' },
};

export const STAGE_I18N: Record<Locale, Record<SkillCategory, string>> = {
  zh: SKILL_CATEGORY_LABELS,
  en: {
    requirements_analysis: 'Discovery',
    user_analysis: 'User Research',
    solution_design: 'Solution Design',
    design_acceptance: 'Design QA',
    effect_validation: 'Validation',
  },
  ja: {
    requirements_analysis: '要件定義',
    user_analysis: 'ユーザー分析',
    solution_design: '設計',
    design_acceptance: 'デザイン検収',
    effect_validation: '効果検証',
  },
};

export const INFOGRAPHIC_I18N: Record<Locale, Record<InfographicType, string>> = {
  zh: { flow: '流程拆解', compare: '方案对比', checklist: '实践清单', architecture: '分层架构' },
  en: { flow: 'Process', compare: 'Comparison', checklist: 'Checklist', architecture: 'Architecture' },
  ja: { flow: 'プロセス分解', compare: '比較', checklist: 'チェックリスト', architecture: 'レイヤー構造' },
};

export const FALLBACK_HEADLINE_I18N: Record<Locale, { lead: string; turn: string }> = {
  zh: { lead: '本周精选', turn: '设计与 AI 判断力' },
  en: { lead: "This week's picks", turn: 'on design and AI judgment' },
  ja: { lead: '今週の厳選', turn: 'デザインとAIの判断力' },
};

export type ContentLanguage = 'zh' | 'en';

/** 技能正文与下载包的原文语种。中文界面下的中文技能不标注。 */
export const ORIGINAL_LANGUAGE_I18N: Record<Locale, Record<ContentLanguage, string | null>> = {
  zh: { zh: null, en: '英文原文' },
  en: { zh: 'Original Chinese', en: 'English Original' },
  ja: { zh: '中国語原文', en: '英語原文' },
};

const CHAPTER_NUMERALS = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '拾'];
const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
// 日文汉数字「一」单独出现时像破折号，改用两位序号。
const JA_NUMERALS = CHAPTER_NUMERALS.map((_, index) => String(index + 1).padStart(2, '0'));

export function chapterNumeral(numeral: string, locale: Locale): string {
  const index = CHAPTER_NUMERALS.indexOf(numeral);
  if (index < 0 || locale === 'zh') return numeral;
  return (locale === 'en' ? ROMAN_NUMERALS : JA_NUMERALS)[index];
}

export function chapterNumeralAt(index: number, locale: Locale): string {
  const numeral = CHAPTER_NUMERALS[index];
  return numeral ? chapterNumeral(numeral, locale) : '';
}

/**
 * 热门检索词。正文仍以中文为主时，英日关键词同时匹配对应的中文词。
 * 每组第一项为中文原词。
 */
export const SEARCH_ALIASES: ReadonlyArray<{ zh: string; en: string; ja: string }> = [
  { zh: '设计系统', en: 'Design system', ja: 'デザインシステム' },
  { zh: '智能 UI', en: 'Generative UI', ja: '生成UI' },
  { zh: '摩擦设计', en: 'Friction design', ja: 'フリクションデザイン' },
  { zh: '同理心地图', en: 'Empathy map', ja: '共感マップ' },
  { zh: '视觉验收', en: 'Visual QA', ja: 'ビジュアル検収' },
];

const EXTRA_ALIASES: ReadonlyArray<{ zh: string; en: string; ja: string }> = [
  { zh: '用户研究', en: 'User research', ja: 'ユーザーリサーチ' },
  { zh: '无障碍', en: 'Accessibility', ja: 'アクセシビリティ' },
  { zh: '可用性', en: 'Usability', ja: 'ユーザビリティ' },
  { zh: '组件', en: 'Component', ja: 'コンポーネント' },
  { zh: '访谈', en: 'Interview', ja: 'インタビュー' },
  { zh: '用户画像', en: 'Persona', ja: 'ペルソナ' },
  { zh: '原型', en: 'Prototype', ja: 'プロトタイプ' },
  { zh: '动效', en: 'Motion', ja: 'モーション' },
  { zh: '智能体', en: 'Agent', ja: 'エージェント' },
  { zh: '工作流', en: 'Workflow', ja: 'ワークフロー' },
  { zh: '竞品', en: 'Competitor', ja: '競合' },
  { zh: '评审', en: 'Review', ja: 'レビュー' },
];

export function hotKeywords(locale: Locale): string[] {
  return SEARCH_ALIASES.map((group) => group[locale]);
}

/** 返回查询词及其跨语种别名；中文界面保持原样。 */
export function expandSearchQuery(query: string, locale: Locale): string[] {
  const q = query.trim();
  if (!q) return [];
  if (locale === 'zh') return [q];
  const needle = q.normalize('NFKC').toLowerCase();
  const group = [...SEARCH_ALIASES, ...EXTRA_ALIASES].find(
    (item) => item.en.toLowerCase() === needle || item.ja.toLowerCase() === needle,
  );
  if (!group) return [q];
  return Array.from(new Set([q, group.zh, group.en, group.ja]));
}
