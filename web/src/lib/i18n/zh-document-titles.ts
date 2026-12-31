import { getSkills } from '@/lib/skills-store';
import { getIssueById, getPublishedArticleById, getPublishedArticleIds, getPublishedIssueIds } from '@/lib/store';
import { formatIssueLabel } from '@/lib/v2-content';

export interface ZhDocumentTitles {
  issues: Record<string, string>;
  articles: Record<string, string>;
  skills: Record<string, string>;
}

/** 中文源标题，供切回 zh 时还原 document.title。 */
export function listZhDocumentTitles(): ZhDocumentTitles {
  const issues: Record<string, string> = {};
  const articles: Record<string, string> = {};
  const skills: Record<string, string> = {};

  for (const { id } of getPublishedIssueIds()) {
    const issue = getIssueById(id);
    if (issue?.status === 'published') issues[id] = formatIssueLabel(issue);
  }
  for (const { id } of getPublishedArticleIds()) {
    const article = getPublishedArticleById(id);
    if (article?.title?.trim()) articles[id] = article.title.trim();
  }
  for (const skill of getSkills()) {
    if (skill.id !== 'packages' && skill.name?.trim()) skills[skill.id] = skill.name.trim();
  }

  return { issues, articles, skills };
}
