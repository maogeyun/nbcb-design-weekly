import type { Locale } from '@/lib/i18n/locale';
import type { Skill, SkillCategory } from '@/types';
import { SKILL_CATEGORY_ORDER } from '@/lib/constants';
import {
  compareRankThenIndex,
  matchRank,
  skillSearchFields,
} from '@/lib/search-match';

const SKILL_CATEGORY_SET = new Set<string>(SKILL_CATEGORY_ORDER);

export function parseSkillCategory(raw: string | null): SkillCategory | undefined {
  if (!raw || !SKILL_CATEGORY_SET.has(raw)) {
    return undefined;
  }
  return raw as SkillCategory;
}

export function filterSkillsByCategory(
  skills: Skill[],
  category?: SkillCategory,
): Skill[] {
  if (!category) {
    return skills;
  }
  return skills.filter((skill) => skill.category === category);
}

export function filterSkillsByKeyword(skills: Skill[], keyword: string, locale: Locale = 'zh'): Skill[] {
  const q = keyword.trim();
  if (!q) return [];

  return skills
    .map((skill, index) => ({
      skill,
      rank: matchRank(skillSearchFields(skill, locale), q, locale),
      index,
    }))
    .filter((item) => item.rank > 0)
    .sort((a, b) => compareRankThenIndex(a.rank, b.rank, a.index, b.index))
    .map((item) => item.skill);
}

export interface SkillDownload {
  href: string;
  filename?: string;
  external?: boolean;
}

/** 解析技能下载目标：有文件包时优先下载文件包，否则回退到 Markdown 或外链。 */
export function getSkillDownload(skill: Skill): SkillDownload | null {
  if (skill.package_path) {
    return {
      href: `/skills/${skill.package_path}`,
      filename: skill.package_path.split('/').pop(),
    };
  }
  if (skill.file_path) {
    return {
      href: `/skills/${skill.file_path}`,
      filename: skill.file_path.split('/').pop() ?? skill.file_path,
    };
  }
  if (skill.download_url) {
    return {
      href: skill.download_url,
      external: true,
    };
  }
  return null;
}
