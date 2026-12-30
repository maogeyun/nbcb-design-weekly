import Link from 'next/link';
import type { Skill } from '@/types';
import { SKILL_CATEGORY_LABELS } from '@/lib/constants';
import { preferredSkillSummary } from '@/lib/search-match';
import { ArrowUpRight } from '@/components/v3/V3Arrows';

export function RelatedSkill({
  skill,
  code,
  showStage = false,
}: {
  skill: Skill;
  code?: string;
  showStage?: boolean;
}) {
  return (
    <Link href={`/skills/${encodeURIComponent(skill.id)}`} className="v2-related-skill">
      <span className={`v3-rail__num${showStage ? ' v3-rail__num--split' : ''}`}>
        <span>
          {code ? <b>{code}</b> : null}
          {showStage ? `${code ? ' · ' : ''}${SKILL_CATEGORY_LABELS[skill.category]}` : null}
        </span>
        <span aria-hidden="true"><ArrowUpRight /></span>
      </span>
      <strong>{skill.name}</strong>
      <span className="v2-related-skill__desc">{preferredSkillSummary(skill)}</span>
    </Link>
  );
}
