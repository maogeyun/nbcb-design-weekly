/**
 * 构建期把英文覆盖层打进首屏包，默认语言 en 时无需再请求 JSON。
 */
import type { LocaleOverlay, OverlayTable } from './overlay';
import articlesJson from '../../../i18n-content/en/articles.json';
import issuesJson from '../../../i18n-content/en/issues.json';
import skillsJson from '../../../i18n-content/en/skills.json';

function table(payload: { data: OverlayTable }): OverlayTable {
  return payload.data;
}

export const DEFAULT_EN_OVERLAY: LocaleOverlay = {
  issues: table(issuesJson as { data: OverlayTable }),
  articles: table(articlesJson as { data: OverlayTable }),
  skills: table(skillsJson as { data: OverlayTable }),
};
