import type { SkillCategory } from '@/types';
import { SKILL_CATEGORY_LABELS } from '@/lib/constants';

const CHIP_CLASS: Record<SkillCategory, string> = {
  requirements_analysis: 'v2-chip v2-chip--skill-req',
  user_analysis: 'v2-chip v2-chip--skill-user',
  solution_design: 'v2-chip v2-chip--skill-solution',
  design_acceptance: 'v2-chip v2-chip--skill-accept',
  effect_validation: 'v2-chip v2-chip--skill-effect',
};

export function V2SkillCategoryChip({ category }: { category: SkillCategory }) {
  return (
    <span className={CHIP_CLASS[category]}>
      <span className="v2-dot" />
      {SKILL_CATEGORY_LABELS[category]}
    </span>
  );
}
