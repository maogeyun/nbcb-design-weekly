import type { Skill } from '@/types';
import type { Locale } from '@/lib/i18n/locale';
import { getI18n } from '@/lib/i18n/translate';

/** 详情页「技能信息」已使用的适用角色，列表卡复用同一真实字段。 */
export const SKILL_APPLICABLE_ROLE = '设计 / 产品';

const TEMPLATE_HEADING_RE = /^(#{1,3})\s+(.+?)\s*$/;
const TEMPLATE_TITLE_RES = [
  /(交付模板|输出模板)/,
  /\b(?:output|deliverables?|delivery|report|reusable)\s+(?:format\s+)?templates?\b/i,
  /(?:出力|納品|成果物|アウトプット|レポート|再利用)(?:用)?(?:の)?(?:テンプレート|雛形|ひな形)/,
];

/** 中英日三语的「交付 / 输出模板」标题。 */
export function isTemplateHeading(title: string): boolean {
  return TEMPLATE_TITLE_RES.some((pattern) => pattern.test(title));
}

export function skillApplicabilityLabel(skill: Pick<Skill, 'category'>, locale: Locale = 'zh'): string {
  return getI18n(locale).applicability(skill.category);
}

export interface SkillMarkdownChunk {
  type: 'markdown';
  text: string;
}

export interface SkillTemplateChunk {
  type: 'template';
  headingLine: string;
  title: string;
  body: string;
}

export type SkillContentChunk = SkillMarkdownChunk | SkillTemplateChunk;

export function splitSkillContent(content: string): SkillContentChunk[] {
  const lines = content.split(/\r?\n/);
  const chunks: SkillContentChunk[] = [];
  let markdownBuffer: string[] = [];
  let index = 0;

  const flushMarkdown = () => {
    const text = markdownBuffer.join('\n').trim();
    if (text) {
      chunks.push({ type: 'markdown', text });
    }
    markdownBuffer = [];
  };

  while (index < lines.length) {
    const line = lines[index] ?? '';
    const headingMatch = TEMPLATE_HEADING_RE.exec(line);
    const title = headingMatch?.[2]?.replace(/#+\s*$/, '').trim() ?? '';
    if (headingMatch && isTemplateHeading(title)) {
      flushMarkdown();
      const level = headingMatch[1].length;
      const bodyLines: string[] = [];
      index += 1;
      while (index < lines.length) {
        const next = lines[index] ?? '';
        const nextHeading = TEMPLATE_HEADING_RE.exec(next);
        if (nextHeading && nextHeading[1].length <= level) {
          break;
        }
        bodyLines.push(next);
        index += 1;
      }
      chunks.push({
        type: 'template',
        headingLine: line,
        title,
        body: bodyLines.join('\n').trim(),
      });
      continue;
    }
    markdownBuffer.push(line);
    index += 1;
  }

  flushMarkdown();
  return chunks.length > 0 ? chunks : [{ type: 'markdown', text: content }];
}

export function skillTemplateCopyText(chunk: SkillTemplateChunk): string {
  return [chunk.title, chunk.body].filter(Boolean).join('\n\n');
}

/** 下载按钮带上真实文件后缀，例如「下载 Skill (.md)」。 */
export function skillDownloadLabel(filename?: string, locale: Locale = 'zh'): string {
  return getI18n(locale).download(filename);
}
