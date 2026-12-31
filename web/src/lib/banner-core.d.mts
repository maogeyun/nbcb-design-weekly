import type {
  BannerCardConfig,
  BannerConfig,
  BannerHighlightPath,
  BannerLogo,
  BannerMotif,
  BannerTemplate,
  BannerTimelinePoint,
  WeeklyIssue,
} from '../types';

export type BannerSource = Partial<
  Pick<
    WeeklyIssue,
    | 'issue_number'
    | 'publish_date'
    | 'is_special'
    | 'editorial_retrospective'
    | 'editorial_notes'
    | 'special_sections'
  >
> & {
  banner_template?: unknown;
  banner_config?: unknown;
};

export type BannerField = keyof BannerConfig;

export type ResolvedBannerCard = Required<BannerCardConfig>;

export interface ResolvedBanner {
  template: BannerTemplate;
  year: number;
  previousYear: number;
  stamp: string;
  header: string;
  mobileHeader: string;
  secondary: string;
  title: string;
  subtitle: string;
  motif: BannerMotif;
  logo: BannerLogo;
  /** null 表示使用母版原始 6 节点折线 */
  timeline: BannerTimelinePoint[] | null;
  highlightPath: BannerHighlightPath;
  swatches: string[];
  rulerLabels: [string, string];
  card: ResolvedBannerCard | null;
  alt: string;
}

export interface BannerValidation {
  template: BannerTemplate | undefined;
  config: BannerConfig | undefined;
  errors: string[];
  warnings: string[];
}

export interface SpecialChapter {
  anchor: string;
  kind: 'review' | 'section' | 'notes';
  title: string;
  label: string;
}

export const BANNER_TEMPLATES: BannerTemplate[];
export const BANNER_MOTIFS: BannerMotif[];
export const BANNER_LOGOS: BannerLogo[];
export const BANNER_HIGHLIGHT_PATHS: BannerHighlightPath[];
export const BANNER_DEFAULT_SWATCHES: string[];
export const BANNER_DEFAULT_RULER: [string, string];
export const BANNER_TIMELINE_MIN: number;
export const BANNER_TIMELINE_MAX: number;
export const BANNER_CARD_ITEM_LIMIT: number;
export const BANNER_TEMPLATE_META: Record<
  BannerTemplate,
  { label: string; motif: BannerMotif; logos: BannerLogo[]; fields: BannerField[] }
>;

export function cardItemsFitOneRow(items: string[]): boolean;
export function normalizeBannerTemplate(value: unknown): BannerTemplate | undefined;
export function resolveBannerTemplate(issue: BannerSource): BannerTemplate;
export function bannerFieldsFor(template: BannerTemplate, motif?: BannerMotif): BannerField[];
export function resolveSpecialChapters(issue: BannerSource): SpecialChapter[];
export function validateBanner(issue: BannerSource): BannerValidation;
export function resolveBanner(issue: BannerSource): ResolvedBanner;
export function withPublicBanner<T extends BannerSource>(
  issue: T,
): Omit<T, 'banner_template' | 'banner_config'> & {
  banner_template: BannerTemplate;
  banner_config?: BannerConfig;
};
