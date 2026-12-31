import type { SpineBadgeVariant } from '@/lib/spine-badge';

export type ArticleCategory = 'ui_design' | 'design_experience' | 'ai_frontier';
export type ArticleStatus =
  | 'candidate'
  | 'selected'
  | 'published'
  | 'rejected'
  | 'archived';
export type IssueStatus = 'draft' | 'published' | 'unpublished';
export type LinkStatus = 'link_ok' | 'link_broken' | 'link_unknown';

export interface ArticleAttachment {
  original_name: string;
  stored_name: string;
  url: string;
  size: number;
  mime_type: string;
  uploaded_at: string;
}

export interface ArticleKeyPoint {
  title: string;
  summary: string;
}

export interface ArticleInfographicFlow {
  type: 'flow';
  title: string;
  caption?: string;
  steps: Array<{ title: string; desc: string }>;
}

export interface ArticleInfographicCompare {
  type: 'compare';
  title: string;
  caption?: string;
  left: { title: string; items: string[] };
  right: { title: string; items: string[] };
}

export interface ArticleInfographicChecklist {
  type: 'checklist';
  title: string;
  caption?: string;
  items: Array<{ title: string; desc: string }>;
}

export interface ArticleInfographicArchitecture {
  type: 'architecture';
  title: string;
  caption?: string;
  layers: Array<{
    name: string;
    blocks: Array<{ name: string; note?: string }>;
  }>;
}

export type ArticleInfographic = (
  | ArticleInfographicFlow
  | ArticleInfographicCompare
  | ArticleInfographicChecklist
  | ArticleInfographicArchitecture
) & {
  /** 按原稿逐字保留：允许省略 desc、清单 5 项、每层 1 块；缺省时沿用常规校验 */
  verbatim?: boolean;
};

export interface Article {
  id: string;
  title: string;
  original_url: string;
  source_name: string;
  published_at: string;
  category: ArticleCategory;
  introduction: string;
  language: 'zh' | 'en';
  link_status: LinkStatus;
  status: ArticleStatus;
  issue_id?: string;
  sort_order?: number;
  intro_reviewed: boolean;
  click_count?: number;
  attachment?: ArticleAttachment | null;
  /** 适合关注标签；缺省或为空时前台隐藏 */
  focus_tags?: string[];
  /** 详情顶部要点卡，最多 3 条；缺省或为空时前台隐藏 */
  key_points?: ArticleKeyPoint[];
  /** 详情信息图；缺省或结构不完整时前台隐藏 */
  infographic?: ArticleInfographic;
  /** 设计落地启示；缺省或为空时前台隐藏 */
  ued_takeaway?: string;
  /** 关联设计技能 id；缺省或为空时前台隐藏 */
  related_skill_ids?: string[];
}

export interface ReadingTheme {
  title: string;
  subtitle: string;
}

export interface EditorialLink {
  label: string;
  href: string;
}

export interface EditorialRetrospectiveIssue {
  issue_id: string;
  number: string;
  theme: string;
  /** 以下为原稿表格的原始取值 */
  source_label?: string;
  publish_date?: string;
  article_count?: number;
}

/** 原稿正文里的链接与站内文章的对应关系 */
export interface EditorialSourceLink extends EditorialLink {
  original_url: string;
}

export interface EditorialRetrospectiveThread {
  code: string;
  title: string;
  source_title?: string;
  /** 收起时展示的短述与链接 */
  summary: string;
  links: EditorialLink[];
  /** 原稿全文（Markdown 链接写法）；有值时可展开阅读 */
  body?: string;
  source_links?: EditorialSourceLink[];
}

export interface EditorialRetrospective {
  kicker: string;
  title: string;
  source_title?: string;
  intro: string;
  issues: EditorialRetrospectiveIssue[];
  threads_intro?: string;
  threads: EditorialRetrospectiveThread[];
}

export interface EditorialSkillRef {
  id: string;
  label: string;
}

export interface EditorialNotesQuestion {
  title: string;
  body: string;
  skills: EditorialSkillRef[];
}

export interface EditorialNotes {
  kicker: string;
  title: string;
  source_title?: string;
  intro: string;
  questions: EditorialNotesQuestion[];
  skills_intro?: string;
  /** 不属于单个问题的对照技能 */
  extra_skills?: Array<{ title: string; skills: EditorialSkillRef[] }>;
  footer: string;
}

export interface SpecialSection {
  id: string;
  title: string;
  article_ids: string[];
}

/** 首页右侧 Banner 模板 */
export type BannerTemplate = 'regular' | 'special-2027' | 'topic-ai' | 'topic-system';

/** 规格书里的旧写法，读取和保存时归一为 BannerTemplate */
export type BannerTemplateAlias = 'special' | 'topic_ai' | 'topic_system';

export type BannerMotif =
  | 'regular_wave_grid'
  | 'annual_timeline_2027'
  | 'ai_node_graph'
  | 'system_token_ruler';

export type BannerLogo = 'octopus_white' | 'octopus_cobalt' | 'octopus_ink';

/** AI 节点矩阵的预置高亮路径 */
export type BannerHighlightPath = 'default' | 'lower' | 'upper';

export interface BannerTimelinePoint {
  label: string;
  /** 旧折线的高度，刻度不再使用，保存时丢弃 */
  value?: number;
}

export interface BannerCardConfig {
  kicker?: string;
  title?: string;
  items?: string[];
}

/** 每期 Banner 覆盖项；缺省字段使用模板默认值 */
export interface BannerConfig {
  /** 目标年份；跨年特刊需显式填写 */
  year?: number;
  previous_year?: number;
  stamp_text?: string;
  header_label?: string;
  secondary_label?: string;
  title?: string;
  subtitle?: string;
  motif?: BannerMotif;
  logo?: BannerLogo;
  timeline?: BannerTimelinePoint[];
  highlight_path?: BannerHighlightPath;
  swatches?: string[];
  ruler_labels?: [string, string];
  card?: BannerCardConfig;
  alt?: string;
}

export interface WeeklyIssue {
  id: string;
  issue_number: number;
  title: string;
  publish_date: string;
  status: IssueStatus;
  cover_summary?: string;
  article_ids: string[];
  /** 本期阅读主线，最多 3 条；缺省或为空时前台隐藏 */
  reading_themes?: ReadingTheme[];
  /** 重点精读文章 id，最多 3 篇，第 1 篇为首推；缺省或为空时取当期前 3 篇 */
  featured_article_ids?: string[];
  /** 特刊标记；普通周刊缺省为否 */
  is_special?: boolean;
  /** 特刊角标文案，如「跨年特刊」 */
  special_badge?: string;
  /** 特刊回看；缺省时前台隐藏 */
  editorial_retrospective?: EditorialRetrospective;
  /** 特刊编辑手记；缺省时前台隐藏 */
  editorial_notes?: EditorialNotes;
  /** 特刊文章分区；缺省时前台按普通列表展示 */
  special_sections?: SpecialSection[];
  /** 首页 Banner 模板；缺省时特刊用 special-2027，其余用 regular。只影响外观 */
  banner_template?: BannerTemplate | BannerTemplateAlias;
  banner_config?: BannerConfig;
  /** 蓝脊徽章，如 '05-Annual-Review'；缺省或非法值时按自动规则回落 */
  badgeVariant?: SpineBadgeVariant;
}

export interface CategoryCounts {
  ui_design: number;
  design_experience: number;
  ai_frontier: number;
}

export interface IssueSummary extends WeeklyIssue {
  article_count: number;
  category_counts: CategoryCounts;
}

export interface IssueDetail extends WeeklyIssue {
  articles: Article[];
  article_count: number;
  category_counts: CategoryCounts;
}

/** 首页最新一期：摘要 + 前 3 篇预览文章；articles 为当期全部已发布文章 */
export interface IssueHomePreview extends IssueSummary {
  preview_articles: Article[];
  articles?: Article[];
}

export type SkillCategory =
  | 'requirements_analysis'
  | 'user_analysis'
  | 'solution_design'
  | 'design_acceptance'
  | 'effect_validation';

export interface Skill {
  id: string;
  name: string;
  introduction: string;
  category: SkillCategory;
  file_path?: string;
  package_path?: string;
  download_url?: string;
  /** 可选技能推荐标记 */
  featured?: boolean;
}

export interface SkillsData {
  skills: Skill[];
}
