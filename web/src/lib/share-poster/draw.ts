import { joinSentences, splitSentences } from '@/lib/i18n/text';
import { SHARE_POSTER_COPY } from './copy';
import { toPlainText } from './plain';
import { POSTER_HEIGHT, POSTER_WIDTH, type QrMatrix, type SharePosterModel } from './types';
import type { Locale } from '@/lib/i18n/locale';

const C = {
  paper: '#F4F3EF',
  ink: '#14171F',
  body: '#333843',
  muted: '#4B505B',
  raised: '#FAF9F6',
  blue: '#3276F9',
  lightBlue: '#E1EAFC',
  line: '#C7C9CC',
  dash: '#A9AEB6',
  white: '#FFFFFF',
};

function fonts(locale: Locale) {
  return {
    text:
      locale === 'en'
        ? 'Inter, "PingFang SC", "Noto Sans CJK SC", sans-serif'
        : locale === 'ja'
          ? '"PingFang SC", "Noto Sans CJK JP", "Noto Sans CJK SC", sans-serif'
          : '"PingFang SC", "Noto Sans CJK SC", sans-serif',
    mono: '"JetBrains Mono", "PingFang SC", "Noto Sans CJK SC", monospace',
    latin: 'Inter, "PingFang SC", "Noto Sans CJK SC", sans-serif',
  };
}

type FontKind = 'text' | 'mono' | 'latin';

interface LayoutOpt {
  size: number;
  lh: number;
  weight?: number;
  kind?: FontKind;
  maxW?: number;
  lines?: number;
  minSize?: number;
  color?: string;
  align?: CanvasTextAlign;
}

export function drawSharePoster(
  ctx: CanvasRenderingContext2D,
  model: SharePosterModel,
  artwork: CanvasImageSource,
  qr: QrMatrix,
): void {
  const canvas = ctx.canvas;
  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const F = fonts(model.locale);
  const locale = model.locale;
  const copy = SHARE_POSTER_COPY[locale];

  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const border = (x: number, y: number, w: number, h: number, b: number, color: string) => {
    rect(x, y, w, b, color);
    rect(x, y + h - b, w, b, color);
    rect(x, y + b, b, h - 2 * b, color);
    rect(x + w - b, y + b, b, h - 2 * b, color);
  };
  const dashed = (x: number, y: number, w: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = C.dash;
    ctx.moveTo(x, y + 0.5);
    ctx.lineTo(x + w, y + 0.5);
    ctx.stroke();
    ctx.restore();
  };
  const font = (size: number, weight = 400, kind: FontKind = 'text') => {
    ctx.font = `${weight} ${size}px ${F[kind]}`;
  };
  const graphemes = (value: string) => {
    if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
      return Array.from(new Intl.Segmenter(locale, { granularity: 'grapheme' }).segment(value), (part) => part.segment);
    }
    return Array.from(value);
  };
  const width = (value: string) => ctx.measureText(value).width;
  const clean = (value: string) => toPlainText(value);

  const wrap = (input: string, maxW: number) => {
    const source = clean(input);
    if (!source) return [] as string[];
    const chars = graphemes(source);
    const tokens: Array<{ s: string; latin: boolean }> = [];
    for (const ch of chars) {
      const latin = /[A-Za-z0-9À-ž'’._/@:%+#&-]/.test(ch);
      const prev = tokens[tokens.length - 1];
      if (latin && prev?.latin) prev.s += ch;
      else tokens.push({ s: ch, latin });
    }
    const noStart = /^[，。、；：！？）》」』】…,.!?;:%)]+$/u;
    const noEnd = /^[（《「『【(]+$/u;
    const lines: string[] = [];
    let line = '';
    const push = () => {
      lines.push(line.trimEnd());
      line = '';
    };
    const add = (tok: string) => {
      if (!line && tok === ' ') return;
      if (width((line + tok).trimEnd()) <= maxW) {
        line += tok;
        return;
      }
      if (tok === ' ') {
        push();
        return;
      }
      if (line && noStart.test(tok)) {
        const prev = graphemes(line.trimEnd());
        const last = prev.pop();
        if (last && prev.length && width(last + tok) <= maxW) {
          line = prev.join('');
          push();
          line = last + tok;
          return;
        }
      }
      if (line) {
        const prev = graphemes(line.trimEnd());
        if (prev.length > 1 && noEnd.test(prev[prev.length - 1] ?? '')) {
          const last = prev.pop() ?? '';
          line = prev.join('');
          push();
          line = last;
          if (width(line + tok) <= maxW) {
            line += tok;
            return;
          }
        }
        push();
      }
      if (width(tok) <= maxW) {
        line = tok;
        return;
      }
      for (const ch of graphemes(tok)) {
        if (line && width(line + ch) > maxW) push();
        line += ch;
      }
    };
    for (const token of tokens) add(token.s);
    if (line.trim()) push();
    return lines;
  };

  const ellipsis = (line: string, maxW: number) => {
    const parts = graphemes(line.trimEnd());
    while (parts.length && width(`${parts.join('').trimEnd()}…`) > maxW) parts.pop();
    return `${parts.join('').trimEnd()}…`;
  };

  const layout = (value: string, opt: LayoutOpt) => {
    ctx.letterSpacing = '0px';
    const max = opt.maxW ?? 780;
    const limit = opt.lines ?? 1;
    const min = opt.minSize ?? opt.size;
    let size = opt.size;
    let lh = opt.lh;
    let lines: string[] = [];
    for (;;) {
      font(size, opt.weight ?? 400, opt.kind ?? 'text');
      lines = wrap(value, max);
      if (lines.length <= limit || size <= min) break;
      size = Math.max(min, size - 2);
      lh = Math.round((opt.lh * size) / opt.size);
    }
    if (lines.length > limit) {
      lines = lines.slice(0, limit);
      lines[limit - 1] = ellipsis(lines[limit - 1] ?? '', max);
    }
    return { lines, size, lh, max, limit };
  };

  const text = (value: string, x: number, y: number, opt: LayoutOpt) => {
    const laid = layout(value, opt);
    font(laid.size, opt.weight ?? 400, opt.kind ?? 'text');
    ctx.fillStyle = opt.color ?? C.ink;
    ctx.textBaseline = 'middle';
    ctx.textAlign = opt.align ?? 'left';
    laid.lines.forEach((line, i) => {
      const tx = ctx.textAlign === 'right' ? x + laid.max : ctx.textAlign === 'center' ? x + laid.max / 2 : x;
      ctx.fillText(line, tx, y + i * laid.lh + laid.lh / 2);
    });
    ctx.textAlign = 'left';
    return laid.lines.length ? laid.lines.length * laid.lh : 0;
  };

  const badge = (label: string, stamp: boolean) => {
    font(22, 600, 'text');
    let value = clean(label);
    const max = 740;
    while (width(value) > max) value = ellipsis(value.replace(/…$/, ''), max);
    const w = Math.ceil(width(value)) + 36;
    rect(76, 624, w, 40, stamp ? C.blue : C.lightBlue);
    if (stamp) border(76, 624, w, 40, 2, C.ink);
    text(value, 94, 624, {
      size: 22,
      lh: 40,
      weight: 600,
      maxW: max,
      lines: 1,
      color: stamp ? C.white : C.ink,
    });
  };

  const fitSentences = (raw: string, maxW: number, maxLines: number, size: number, lh: number, weight: number) => {
    const plain = clean(raw);
    if (!plain) return '';
    const sentences = splitSentences(plain);
    font(size, weight, 'text');
    let kept: string[] = [];
    for (const sentence of sentences) {
      const next = joinSentences([...kept, sentence], plain);
      if (wrap(next, maxW).length <= maxLines) kept.push(sentence);
      else break;
    }
    if (kept.length === 0) return plain;
    return joinSentences(kept, plain);
  };

  ctx.textBaseline = 'middle';
  rect(0, 0, POSTER_WIDTH, POSTER_HEIGHT, C.paper);
  ctx.fillStyle = 'rgba(20,23,31,0.045)';
  for (let x = 32; x < POSTER_WIDTH; x += 30) ctx.fillRect(x, 0, 1, POSTER_HEIGHT);
  for (let y = 0; y < POSTER_HEIGHT; y += 30) ctx.fillRect(32, y, 868, 1);

  rect(0, 0, 32, POSTER_HEIGHT, C.blue);
  text(model.spine, 0, 42, { size: 15, lh: 22, weight: 700, kind: 'mono', maxW: 32, align: 'center', color: C.white });
  if (model.spine !== 'V3') {
    text('V3', 0, 66, { size: 12, lh: 18, weight: 500, kind: 'mono', maxW: 32, align: 'center', color: C.white });
  }
  ctx.save();
  ctx.translate(16, 720);
  ctx.rotate(-Math.PI / 2);
  text('ATELIER RISOGRAPH · MOYU WEEKLY · 2027', -340, -12, {
    size: 13,
    lh: 24,
    weight: 500,
    kind: 'mono',
    maxW: 680,
    align: 'center',
    color: C.white,
  });
  ctx.restore();
  text('2027', 0, 1380, { size: 10, lh: 16, weight: 600, kind: 'mono', maxW: 32, align: 'center', color: C.white });

  rect(76, 48, 20, 20, C.blue);
  text('MOYU WEEKLY', 108, 40, { size: 28, lh: 36, weight: 800, kind: 'latin', maxW: 400 });
  text(model.header, 508, 40, { size: 18, lh: 36, weight: 500, kind: 'mono', maxW: 348, align: 'right', color: C.muted });
  rect(76, 108, 780, 2, C.ink);

  rect(84, 140, 780, 460, C.ink);
  rect(76, 132, 780, 460, C.ink);
  ctx.drawImage(artwork, 78, 134, 456, 456);
  rect(534, 134, 320, 456, C.ink);

  text(`RISO PLATE · ${model.plate}`, 558, 160, {
    size: 18,
    lh: 26,
    weight: 500,
    kind: 'mono',
    maxW: 272,
    color: C.raised,
  });
  text(model.index, 554, 202, { size: 164, lh: 168, minSize: 64, weight: 800, kind: 'latin', maxW: 276, color: C.blue });
  rect(558, 390, 272, 1, C.muted);
  model.meta.filter(Boolean).slice(0, 3).forEach((item, i) => {
    const y = 408 + i * 52;
    rect(558, y + 11, 8, 8, i === 0 ? C.blue : C.raised);
    text(item, 578, y, { size: 18, lh: 30, minSize: 14, weight: 500, kind: 'mono', maxW: 252, color: C.raised });
  });

  ctx.save();
  ctx.beginPath();
  ctx.rect(76, 624, 780, 512);
  ctx.clip();

  if (model.kind === 'issue') {
    badge(model.badge, false);
    let size = 66;
    while (size > 42) {
      font(size, 800, 'text');
      if (width(clean(model.lead)) <= 780 && (!model.turn || width(clean(model.turn)) <= 780)) break;
      size -= 2;
    }
    const lh = Math.round((84 * size) / 66);
    text(model.lead, 76, 688, { size, lh, weight: 800, maxW: 780, lines: 1, color: C.ink });
    if (model.turn) text(model.turn, 76, 772, { size, lh, weight: 800, maxW: 780, lines: 1, color: C.blue });
    dashed(76, 884, 780);
    rect(76, 920, 10, 10, C.blue);
    text(copy.editor, 100, 908, { size: 19, lh: 32, weight: 600, color: C.muted, maxW: 756 });
    const excerpt = fitSentences(model.excerpt, 780, 4, 29, 44, 400);
    text(excerpt, 76, 952, { size: 29, lh: 44, weight: 400, lines: 4, maxW: 780, color: C.body });
  } else if (model.kind === 'article') {
    badge(model.badge, true);
    let ts = 60;
    let tl = 70;
    font(ts, 800, 'text');
    if (wrap(model.title, 780).length > 2) {
      ts = 54;
      tl = 64;
    }
    let y = 680;
    y += text(model.title, 76, y, { size: ts, lh: tl, lines: 3, weight: 800, maxW: 780, color: C.ink });
    const excerpt = fitSentences(model.excerpt, 780, 4, 27, 40, 400);
    if (model.originalTitle && clean(model.originalTitle) !== clean(model.title)) {
      const summaryLines = layout(excerpt, { size: 27, lh: 40, lines: 4, maxW: 780 }).lines.length;
      if (y + 8 + 32 + 24 + 24 + summaryLines * 40 <= 1080) {
        y += 8;
        y += text(model.originalTitle, 76, y, {
          size: 24,
          lh: 32,
          weight: 400,
          kind: 'latin',
          lines: 1,
          maxW: 780,
          color: C.muted,
        });
      }
    }
    y += 24;
    dashed(76, y, 780);
    y += 24;
    text(excerpt, 76, y, { size: 27, lh: 40, lines: 4, maxW: 780, color: C.body });
    rect(76, 1084, 780, 1, C.line);
    if (model.source) text(model.source, 76, 1100, { size: 21, lh: 32, weight: 500, maxW: 574, color: C.muted });
    if (model.date) {
      text(model.date, 670, 1100, {
        size: 19,
        lh: 32,
        weight: 500,
        kind: 'mono',
        maxW: 186,
        align: 'right',
        color: C.muted,
      });
    }
  } else {
    badge(model.badge, false);
    let y = 688;
    y += text(model.title, 76, y, { size: 60, lh: 72, lines: 3, weight: 800, maxW: 780, color: C.ink });
    y += 24;
    dashed(76, y, 780);
    y += 28;
    const excerpt = fitSentences(model.excerpt, 780, 4, 30, 44, 400);
    text(excerpt, 76, y, { size: 30, lh: 44, lines: 4, maxW: 780, color: C.body });
  }
  ctx.restore();

  rect(76, 1172, 780, 224, C.raised);
  border(76, 1172, 780, 224, 1, C.ink);
  rect(76, 1172, 780, 2, C.ink);
  rect(108, 1210, 32, 6, C.blue);
  text(copy.scan, 108, 1230, { size: 36, lh: 46, minSize: 28, weight: 800, maxW: 524, color: C.ink });
  text('Moyu Weekly · design-weekly.apps.grok.bot', 108, 1290, {
    size: 20,
    lh: 28,
    minSize: 16,
    weight: 600,
    kind: 'latin',
    maxW: 524,
    color: C.body,
  });
  text(copy.brandSub, 108, 1328, { size: 18, lh: 26, weight: 400, maxW: 524, color: C.muted });

  rect(664, 1204, 160, 160, C.white);
  border(664, 1204, 160, 160, 2, C.ink);
  ctx.fillStyle = C.ink;
  const n = qr.size;
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (!qr.isDark(r, c)) continue;
      const x0 = Math.round(678 + (c * 136) / n);
      const x1 = Math.round(678 + ((c + 1) * 136) / n);
      const y0 = Math.round(1216 + (r * 136) / n);
      const y1 = Math.round(1216 + ((r + 1) * 136) / n);
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
  }
}
