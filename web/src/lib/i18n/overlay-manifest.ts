import fs from 'fs';
import path from 'path';
import { OVERLAY_COLLECTIONS, overlayKey } from './overlay';

/** 构建期列出已生成的译文文件，浏览器只请求存在的文件。 */
export function listAvailableOverlays(root = path.join(process.cwd(), 'public', 'static-data', 'i18n')): string[] {
  const keys: string[] = [];
  for (const locale of ['en', 'ja'] as const) {
    for (const collection of OVERLAY_COLLECTIONS) {
      if (fs.existsSync(path.join(root, locale, `${collection}.json`))) keys.push(overlayKey(locale, collection));
    }
  }
  return keys;
}
