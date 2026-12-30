import fs from 'fs';
import path from 'path';
import {
  LEGACY_MOBILE_DETAILS,
  LEGACY_MOBILE_ID_RE,
  LEGACY_MOBILE_PAGES,
} from '../src/lib/legacy-mobile-routes.mjs';

const SITE_NAME = '宁波银行设计周刊';

// 已生成壳页的路由不会到这里；其余 /m/* 由 404 页兜底回首页。
const FALLBACK_SCRIPT =
  '<script data-legacy-mobile-fallback>(function(){var p=window.location.pathname;' +
  'if(p==="/m"||p.indexOf("/m/")===0){window.location.replace("/");}})();</script>';

function withTrailingSlash(target) {
  return target === '/' ? '/' : `${target}/`;
}

function renderShell(target) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>正在跳转 · ${SITE_NAME}</title>
<link rel="canonical" href="${target}">
<script>window.location.replace("${target}" + window.location.search + window.location.hash);</script>
<meta http-equiv="refresh" content="0; url=${target}">
</head>
<body>
<p>页面已迁移，正在跳转… <a href="${target}">立即前往</a></p>
</body>
</html>
`;
}

function exportedIds(outDir, section) {
  const dir = path.join(outDir, section);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(dir, entry.name, 'index.html')))
    .map((entry) => entry.name)
    .sort();
}

function writeShell(outDir, legacyPath, target) {
  const dir = path.join(outDir, 'm', legacyPath);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), renderShell(withTrailingSlash(target)), 'utf-8');
}

/** 在静态导出目录写入 /m/* 跳转壳页，返回壳页数量。 */
export function writeLegacyMobileRedirects(outDir) {
  const legacyDir = path.join(outDir, 'm');
  if (fs.existsSync(legacyDir)) {
    throw new Error(`[static-export] ${legacyDir} 不应由 Next 导出，旧 /m 页面已退役`);
  }

  let count = 0;
  for (const [from, target] of LEGACY_MOBILE_PAGES) {
    writeShell(outDir, from, target);
    count += 1;
  }

  for (const [from, section] of LEGACY_MOBILE_DETAILS) {
    for (const id of exportedIds(outDir, section)) {
      if (!LEGACY_MOBILE_ID_RE.test(id)) {
        throw new Error(`[static-export] 无法为 ${section}/${id} 生成 /m 跳转壳页`);
      }
      writeShell(outDir, `${from}/${id}`, `/${section}/${id}`);
      count += 1;
    }
  }

  for (const rel of ['404.html', path.join('404', 'index.html')]) {
    const filePath = path.join(outDir, rel);
    if (!fs.existsSync(filePath)) {
      if (rel === '404.html') throw new Error('[static-export] 缺少 404.html，无法写入 /m/* 兜底跳转');
      continue;
    }
    const html = fs.readFileSync(filePath, 'utf-8');
    const charset = /<meta charSet="utf-8"\s*\/?>|<head>/i;
    if (!charset.test(html)) {
      throw new Error(`[static-export] ${rel} 缺少 <head>，无法写入 /m/* 兜底跳转`);
    }
    fs.writeFileSync(filePath, html.replace(charset, (tag) => `${tag}${FALLBACK_SCRIPT}`), 'utf-8');
  }

  return count;
}
