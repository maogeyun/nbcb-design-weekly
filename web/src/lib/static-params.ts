import { getSkills } from '@/lib/skills-store';
import { getPublishedArticleIds, getPublishedIssueIds } from '@/lib/store';

export function getStaticIssueParams() {
  return getPublishedIssueIds();
}

export function getStaticArticleParams() {
  return getPublishedArticleIds();
}

export function getStaticSkillParams() {
  return getSkills()
    .filter((skill) => skill.id !== 'packages')
    .map((skill) => ({ id: skill.id }));
}
