/** 海报正文转纯文本：去 Markdown / HTML，保留链接文字，空白合并。 */
export function toPlainText(input: string | null | undefined): string {
  let text = String(input ?? '');
  text = text.replace(/<[^>]+>/g, ' ');
  text = text.replace(/!\[([^\]]*)]\([^)]*\)/g, '$1');
  text = text.replace(/\[([^\]]+)]\([^)]*\)/g, '$1');
  text = text.replace(/`{1,3}([^`]+)`{1,3}/g, '$1');
  text = text.replace(/[*_~]{1,3}([^*_~]+)[*_~]{1,3}/g, '$1');
  text = text.replace(/^#{1,6}\s+/gm, '');
  text = text.replace(/^\s*[-*+]\s+/gm, '');
  return text.replace(/\s+/g, ' ').trim();
}

export function firstParagraph(input: string | null | undefined): string {
  const raw = String(input ?? '').trim();
  if (!raw) return '';
  const first = raw.split(/\n\s*\n/)[0] ?? raw;
  return toPlainText(first);
}

export function posterDate(value: string | null | undefined): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ''));
  return match ? `${match[1]}.${match[2]}.${match[3]}` : '';
}

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function pad3(value: number): string {
  return String(value).padStart(3, '0');
}
