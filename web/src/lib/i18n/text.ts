/** 与界面语言无关、按正文文字判断的解析工具。 */

const HAN_RE = /[\u3400-\u9fff]/;
const KANA_RE = /[\u3040-\u30ff\u31f0-\u31ff\uff66-\uff9f]/;
const CJK_RE = /[\u3040-\u30ff\u31f0-\u31ff\u3400-\u9fff\uff66-\uff9f]/;

export type TextScript = 'zh' | 'ja' | 'en';

export function hasHan(text: string): boolean {
  return HAN_RE.test(text ?? '');
}

export function hasKana(text: string): boolean {
  return KANA_RE.test((text ?? '').replace(/・/g, ''));
}

export function hasCjk(text: string): boolean {
  return CJK_RE.test(text ?? '');
}

export function detectScript(text: string): TextScript {
  if (hasKana(text)) return 'ja';
  return hasHan(text) ? 'zh' : 'en';
}

/** 技能正文只有中英两种：含汉字即视为中文。 */
export function detectContentLanguage(text: string): 'zh' | 'en' {
  return hasHan(text) ? 'zh' : 'en';
}

/** 以拉丁文字为主、按空格分词的正文。 */
export function isLatinText(text: string): boolean {
  const value = text ?? '';
  const latin = value.match(/[A-Za-z\u00c0-\u024f]/g)?.length ?? 0;
  if (latin === 0) return false;
  const cjk = value.match(/[\u3040-\u30ff\u3400-\u9fff]/g)?.length ?? 0;
  return cjk === 0 || latin > cjk * 8;
}

const ABBREVIATION_RE = /(?:\b(?:e\.g|i\.e|etc|vs|Mr|Mrs|Ms|Dr|Prof|No|Fig|Inc|approx|U\.S)|\b[A-Z])\.$/i;

function splitLatinSentences(text: string): string[] {
  const sentences: string[] = [];
  let start = 0;
  const boundary = /[.!?]+["'”’)\]]*\s+/g;
  let match = boundary.exec(text);
  while (match) {
    const end = match.index + match[0].trimEnd().length;
    const candidate = text.slice(start, end).trim();
    if (!ABBREVIATION_RE.test(candidate)) {
      if (candidate) sentences.push(candidate);
      start = match.index + match[0].length;
    }
    match = boundary.exec(text);
  }
  const tail = text.slice(start).trim();
  if (tail) sentences.push(tail);
  return sentences.length > 0 ? sentences : [text];
}

export function splitSentences(text: string): string[] {
  if (isLatinText(text)) return splitLatinSentences(text);
  const pattern = hasKana(text) ? /[^。！？!?]+(?:[。！？!?]+[」』）]*)?/g : /[^。！？]+[。！？]?/g;
  const matches = text.match(pattern);
  return (matches ?? [text]).map((item) => item.trim()).filter(Boolean);
}

export function joinSentences(parts: string[], sample = parts.join('')): string {
  return parts.join(isLatinText(sample) ? ' ' : '');
}

/** 英文的字符数约为中文的 2.5 倍，按文字放宽长度阈值。 */
export function lengthScale(text: string): number {
  return isLatinText(text) ? 2.5 : 1;
}

const BREAK_MARKERS: Record<TextScript, string[]> = {
  zh: ['先看界面', '再看人做决定', '最后是一篇', '往深一层看', '最后，把视角', '最后，'],
  ja: ['まずは', 'まず、', '続いて', '次に、', 'さらに、', 'もう一歩踏み込むと', '最後に'],
  en: ['First,', 'Next,', 'Then,', 'Digging deeper', 'Looking deeper', 'Finally,', 'Lastly,', 'To close,'],
};

/** 在话语标记前分段。英日文只在句首切分。 */
export function splitByDiscourseMarkers(text: string): string[] {
  const script: TextScript = isLatinText(text) ? 'en' : hasKana(text) ? 'ja' : 'zh';
  const markers = BREAK_MARKERS[script];
  if (script === 'zh') {
    return text
      .split(new RegExp(`(?=${markers.join('|')})`))
      .map((part) => part.trim())
      .filter(Boolean);
  }
  const groups: string[][] = [];
  for (const sentence of splitSentences(text)) {
    if (groups.length === 0 || markers.some((marker) => sentence.startsWith(marker))) groups.push([sentence]);
    else groups[groups.length - 1].push(sentence);
  }
  return groups.map((group) => group.join(script === 'en' ? ' ' : ''));
}

/** 中日文按每分钟 400 字，英文按每分钟 220 词。 */
export function readingMinutes(text: string): number {
  if (isLatinText(text)) {
    const words = text.match(/[A-Za-z0-9\u00c0-\u024f]+(?:['’-][A-Za-z0-9]+)*/g)?.length ?? 0;
    return Math.max(1, Math.round(words / 220));
  }
  const length = text.replace(/\s+/g, '').length;
  return Math.max(1, Math.round(length / 400));
}

const STOP_WORDS = new Set(
  'about after also been being from have into more most only other over such than that their them then there these they this those through using what when where which while will with your design designer designers designing product products user users team teams make makes making help helps based'.split(
    ' ',
  ),
);

/** 相关技能匹配用的英文实词。 */
export function latinKeywords(text: string): Set<string> {
  const words = (text.toLowerCase().match(/[a-z][a-z-]{4,}/g) ?? []).map((word) => word.replace(/s$/, ''));
  return new Set(words.filter((word) => !STOP_WORDS.has(word)));
}
