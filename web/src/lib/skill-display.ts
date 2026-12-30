import type { Skill } from '@/types';
import { SKILL_CATEGORY_LABELS } from '@/lib/constants';

/** 详情页「技能信息」已使用的适用角色，列表卡复用同一真实字段。 */
export const SKILL_APPLICABLE_ROLE = '设计 / 产品';

const TEMPLATE_HEADING_RE = /^(#{1,3})\s+(.+?)\s*$/;
const TEMPLATE_TITLE_RE = /(交付模板|输出模板)/;

export function skillApplicabilityLabel(skill: Pick<Skill, 'category'>): string {
  return `${SKILL_CATEGORY_LABELS[skill.category]} · ${SKILL_APPLICABLE_ROLE}`;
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
    if (headingMatch && TEMPLATE_TITLE_RE.test(title)) {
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
export function skillDownloadLabel(filename?: string): string {
  const ext = filename?.match(/\.[a-z0-9]+$/i)?.[0];
  return ext ? `下载 Skill (${ext.toLowerCase()})` : '下载 Skill';
}
