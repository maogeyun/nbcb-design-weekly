import type { Locale } from '@/lib/i18n/locale';

export const POSTER_WIDTH = 900;
export const POSTER_HEIGHT = 1440;

export type PosterKind = 'issue' | 'article' | 'skill';

export interface QrMatrix {
  size: number;
  isDark: (row: number, col: number) => boolean;
}

interface PosterBase {
  kind: PosterKind;
  locale: Locale;
  fileId: string;
  shareUrl: string;
  spine: 'SP' | 'V3';
  header: string;
  plate: '01' | '02' | '03';
  index: string;
  meta: string[];
  badge: string;
  altTitle: string;
}

export interface IssuePosterModel extends PosterBase {
  kind: 'issue';
  lead: string;
  turn: string;
  excerpt: string;
}

export interface ArticlePosterModel extends PosterBase {
  kind: 'article';
  title: string;
  originalTitle?: string;
  excerpt: string;
  source?: string;
  date?: string;
}

export interface SkillPosterModel extends PosterBase {
  kind: 'skill';
  title: string;
  excerpt: string;
}

export type SharePosterModel = IssuePosterModel | ArticlePosterModel | SkillPosterModel;
