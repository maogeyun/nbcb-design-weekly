import { OG_WECHAT_SRC } from '@/lib/seo';
import { drawSharePoster } from './draw';
import { blobFromCanvas, type SharePosterAsset } from './save';
import { POSTER_HEIGHT, POSTER_WIDTH, type QrMatrix, type SharePosterModel } from './types';

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(label)), ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        window.clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function loadArtwork(): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = 'async';
  img.src = OG_WECHAT_SRC;
  await img.decode();
  return img;
}

async function loadFonts(locale: SharePosterModel['locale']): Promise<void> {
  if (!document.fonts) return;
  await document.fonts.ready;
  const families =
    locale === 'ja'
      ? ['"PingFang SC"', '"Noto Sans CJK JP"', '"Noto Sans CJK SC"', 'Inter', '"JetBrains Mono"']
      : ['"PingFang SC"', '"Noto Sans CJK SC"', 'Inter', '"JetBrains Mono"'];
  await Promise.all(
    families.flatMap((family) =>
      [400, 500, 600, 700, 800].map((weight) => document.fonts.load(`${weight} 32px ${family}`).catch(() => undefined)),
    ),
  );
}

async function loadQr(shareUrl: string): Promise<QrMatrix> {
  const QRCode = (await import('qrcode')).default;
  const created = QRCode.create(shareUrl, { errorCorrectionLevel: 'M' });
  return {
    size: created.modules.size,
    isDark: (row, col) => Boolean(created.modules.get(row, col)),
  };
}

export async function generateSharePoster(model: SharePosterModel, timeoutMs = 10_000): Promise<SharePosterAsset> {
  const work = (async () => {
    const [artwork, qr] = await Promise.all([loadArtwork(), loadQr(model.shareUrl), loadFonts(model.locale)]).then(
      ([image, matrix]) => [image, matrix] as const,
    );
    const canvas = document.createElement('canvas');
    canvas.width = POSTER_WIDTH;
    canvas.height = POSTER_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas');
    ctx.shadowBlur = 0;
    drawSharePoster(ctx, model, artwork, qr);
    const dataUrl = canvas.toDataURL('image/png');
    const blob = await blobFromCanvas(canvas, dataUrl);
    return { dataUrl, blob };
  })();
  return withTimeout(work, timeoutMs, 'timeout');
}
