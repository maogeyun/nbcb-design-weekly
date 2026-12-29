export interface HighlightPart {
  text: string;
  hit: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 纯文本切分关键词，供 React 节点安全渲染，避免 HTML 注入。 */
export function splitHighlight(text: string, query: string): HighlightPart[] {
  const source = text ?? '';
  const needle = query.trim();
  if (!source) return [];
  if (!needle) return [{ text: source, hit: false }];

  const pattern = new RegExp(escapeRegExp(needle), 'ig');
  const parts: HighlightPart[] = [];
  let lastIndex = 0;
  let match = pattern.exec(source);

  while (match) {
    if (match.index > lastIndex) {
      parts.push({ text: source.slice(lastIndex, match.index), hit: false });
    }
    parts.push({ text: match[0], hit: true });
    lastIndex = match.index + match[0].length;
    if (match[0].length === 0) {
      pattern.lastIndex += 1;
    }
    match = pattern.exec(source);
  }

  if (lastIndex < source.length) {
    parts.push({ text: source.slice(lastIndex), hit: false });
  }

  return parts.length > 0 ? parts : [{ text: source, hit: false }];
}
