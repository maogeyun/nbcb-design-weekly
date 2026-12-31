'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import type { ArticleCategory } from '@/types';

const CHIP_CLASS: Record<ArticleCategory, string> = {
  ui_design: 'v2-chip v2-chip--ui',
  design_experience: 'v2-chip v2-chip--experience',
  ai_frontier: 'v2-chip v2-chip--ai',
};

export function V2CategoryChip({ category }: { category: ArticleCategory }) {
  const i18n = useI18n();
  return (
    <span className={CHIP_CLASS[category]}>
      <span className="v2-dot" />
      {i18n.category(category)}
    </span>
  );
}
