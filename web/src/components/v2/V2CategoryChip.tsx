import type { ArticleCategory } from '@/types';
import { CATEGORY_LABELS } from '@/lib/constants';

const CHIP_CLASS: Record<ArticleCategory, string> = {
  ui_design: 'v2-chip v2-chip--ui',
  design_experience: 'v2-chip v2-chip--experience',
  ai_frontier: 'v2-chip v2-chip--ai',
};

export function V2CategoryChip({ category }: { category: ArticleCategory }) {
  return (
    <span className={CHIP_CLASS[category]}>
      <span className="v2-dot" />
      {CATEGORY_LABELS[category]}
    </span>
  );
}
