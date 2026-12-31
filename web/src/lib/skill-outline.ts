import { extractMarkdownHeadings } from '@/lib/v2-content';
import { splitSkillContent, type SkillTemplateChunk } from '@/lib/skill-display';

export interface SkillSection {
  id: string;
  /** 去掉原文自带序号后的标题。 */
  title: string;
  /** 目录用的短标题，去掉末尾括注。 */
  short: string;
  number: number;
}

export interface SkillCompareSide {
  title: string;
  body: string;
}

export type SkillBlock =
  | { type: 'markdown'; text: string; sections: SkillSection[] }
  | { type: 'template'; chunk: SkillTemplateChunk; section: SkillSection }
  | { type: 'compare'; good: SkillCompareSide; bad: SkillCompareSide; sections: SkillSection[] };

export interface SkillOutline {
  level: number;
  sections: SkillSection[];
  blocks: SkillBlock[];
}

interface HeadingLine {
  line: number;
  level: number;
  text: string;
}

const HEADING_RE = /^(#{1,3})\s+(.+?)\s*$/;
const FENCE_RE = /^\s{0,3}(`{3,}|~{3,})/;
const GOOD_RE = /^(?:✅|✔️?|✓)\s*/u;
const BAD_RE = /^(?:❌|✖️?|✗|✘)\s*/u;
const ORDINAL_RE = /^(?:\d{1,2}\s*[.、)）:：](?!\d)|[一二三四五六七八九十]+\s*[、.．]|第\s*(?:\d{1,2}|[一二三四五六七八九十]+)\s*[章節]|[IVX]{1,4}\.\s)\s*/;

/** 只取代码围栏之外的标题。 */
function scanHeadings(lines: string[]): HeadingLine[] {
  const found: HeadingLine[] = [];
  let fence: string | null = null;
  lines.forEach((line, index) => {
    const mark = FENCE_RE.exec(line)?.[1];
    if (mark) {
      if (!fence) fence = mark;
      else if (mark[0] === fence[0] && mark.length >= fence.length) fence = null;
      return;
    }
    if (fence) return;
    const match = HEADING_RE.exec(line);
    if (match) found.push({ line: index, level: match[1].length, text: match[2] });
  });
  return found;
}

function sectionTitle(text: string): string {
  return text.replace(ORDINAL_RE, '').replace(GOOD_RE, '').replace(BAD_RE, '').trim() || text;
}

/** 编号步骤小标题，如「1) 确定目标用户」「Step 2: …」。 */
export function splitStepHeading(text: string): { step: string; title: string } | null {
  const value = text.trim();
  const match = /^(?:(?:step|步骤|ステップ|手順)\s*(\d{1,2})\s*[:：.、)）]?|(\d{1,2})\s*[.、)）:：](?!\d))\s*(.+)$/i.exec(value);
  if (match) return { step: match[1] ?? match[2], title: match[3] };
  const extra = /^(?:(?:phase|stage)\s*(\d{1,2})\s*[:：.\-–—]|第\s*(\d{1,2})\s*(?:步|ステップ|段階)\s*[:：.、]?)\s*(.+)$/i.exec(value);
  return extra ? { step: extra[1] ?? extra[2], title: extra[3] } : null;
}

function compareBody(lines: string[]): { body: string; rule: string } {
  const text = lines.join('\n').trim();
  const rule = /\n\s*(?:-{3,}|\*{3,}|_{3,})$/.exec(text);
  return rule ? { body: text.slice(0, rule.index).trim(), rule: '---' } : { body: text, rule: '' };
}

/** 技能正文的章节编号、模板块与「做 / 不做」对比块。目录与正文共用同一份结果。 */
export function buildSkillOutline(content: string): SkillOutline {
  const sections: SkillSection[] = [];
  const blocks: SkillBlock[] = [];
  const chunks = splitSkillContent(content);
  const parsed = chunks.map((chunk) => {
    if (chunk.type === 'template') return { chunk, lines: [], headings: [] as HeadingLine[] };
    const lines = chunk.text.split(/\r?\n/);
    return { chunk, lines, headings: scanHeadings(lines) };
  });

  const allLevels = parsed.flatMap(({ chunk, headings }) =>
    chunk.type === 'template'
      ? [chunk.headingLine.trim().indexOf(' ')]
      : headings.map((heading) => heading.level),
  );
  const level = allLevels.includes(2) ? 2 : 3;
  const numbered = parsed.flatMap(({ chunk, headings }) =>
    chunk.type === 'template'
      ? chunk.headingLine.trim().indexOf(' ') === level
        ? [chunk.title]
        : []
      : headings.filter((heading) => heading.level === level).map((heading) => heading.text),
  );
  const ids = extractMarkdownHeadings(numbered.map((text) => `## ${text}`).join('\n'));

  const addSection = (text: string): SkillSection => {
    const index = sections.length;
    const title = sectionTitle(text);
    const section = {
      id: ids[index]?.id ?? `section-${index + 1}`,
      title,
      short: title.replace(/\s*(?:（[^（）]*）|\([^()]*\))$/, '').trim() || title,
      number: index + 1,
    };
    sections.push(section);
    return section;
  };

  for (const { chunk, lines, headings } of parsed) {
    if (chunk.type === 'template') {
      const section =
        chunk.headingLine.trim().indexOf(' ') === level
          ? addSection(chunk.title)
          : { id: '', title: chunk.title, short: chunk.title, number: 0 };
      blocks.push({ type: 'template', chunk, section });
      continue;
    }

    let cursor = 0;
    const pushMarkdown = (end: number, lead = '') => {
      const text = [lead, lines.slice(cursor, end).join('\n')].filter(Boolean).join('\n\n').trim();
      const own = headings
        .filter((heading) => heading.level === level && heading.line >= cursor && heading.line < end)
        .map((heading) => addSection(heading.text));
      if (text) blocks.push({ type: 'markdown', text, sections: own });
      cursor = end;
    };

    let lead = '';
    for (let i = 0; i < headings.length - 1; i += 1) {
      const good = headings[i];
      const bad = headings[i + 1];
      if (good.level < 2 || good.level !== bad.level || !GOOD_RE.test(good.text) || !BAD_RE.test(bad.text)) {
        continue;
      }
      const end = headings.slice(i + 2).find((heading) => heading.level <= bad.level)?.line ?? lines.length;
      pushMarkdown(good.line, lead);
      const tail = compareBody(lines.slice(bad.line + 1, end));
      blocks.push({
        type: 'compare',
        good: { title: good.text.replace(GOOD_RE, ''), body: lines.slice(good.line + 1, bad.line).join('\n').trim() },
        bad: { title: bad.text.replace(BAD_RE, ''), body: tail.body },
        sections: good.level === level ? [addSection(good.text), addSection(bad.text)] : [],
      });
      lead = tail.rule;
      cursor = end;
      i += 1;
    }
    pushMarkdown(lines.length, cursor < lines.length ? lead : '');
  }

  return { level, sections, blocks };
}
