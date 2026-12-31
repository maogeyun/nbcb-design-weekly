'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import type { SkillCategory } from '@/types';

const CHIP_CLASS: Record<SkillCategory, string> = {
  requirements_analysis: 'v2-chip v2-chip--skill-req',
  user_analysis: 'v2-chip v2-chip--skill-user',
  solution_design: 'v2-chip v2-chip--skill-solution',
  design_acceptance: 'v2-chip v2-chip--skill-accept',
  effect_validation: 'v2-chip v2-chip--skill-effect',
};

export function V2SkillCategoryChip({ category }: { category: SkillCategory }) {
  const i18n = useI18n();
  return (
    <span className={CHIP_CLASS[category]}>
      <span className="v2-dot" />
      {i18n.stage(category)}
    </span>
  );
}
