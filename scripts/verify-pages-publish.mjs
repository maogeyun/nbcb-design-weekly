import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';
import { validateBanner } from '../web/src/lib/banner-core.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG_PATH = path.join(REPO_ROOT, 'publish.config.json');

const FIXED_ROUTES = [
  'index.html',
  'archive/index.html',
  'skills/index.html',
  'about/index.html',
  'search/index.html',
  'weekly/current/index.html',
];

// 已退役的 /m/* 只允许保留轻量跳转壳页：[旧路径, V2 目标]。
const LEGACY_MOBILE_PAGES = [
  ['m', '/'],
  ['m/archive', '/archive/'],
  ['m/skills', '/skills/'],
  ['m/search', '/search/'],
  ['m/about', '/about/'],
  ['m/weekly/current', '/weekly/current/'],
  ['m/issues/current', '/weekly/current/'],
];
const LEGACY_SHELL_MAX_BYTES = 2048;
const LEGACY_UI_RE = /ios-app|_next\/static|__next_f/;
const LEGACY_LINK_RE = /href="\/m(?:[/?#"])/;

const FORBIDDEN_DIR_NAMES = new Set(['admin', 'api', 'node_modules']);
const SECRET_FILE_RE = /^(?:\.env(?:\..*)?|.*\.(?:pem|key)|id_rsa.*|credentials(?:\..*)?)$/i;

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function loadConfig() {
  const config = readJson(CONFIG_PATH);
  if (config.publishDirectory !== 'static-site') {
    throw new Error('publish.config.json 的 publishDirectory 必须是 static-site');
  }
  if (config.cloudflarePages?.buildDirectory !== 'static-site') {
    throw new Error('publish.config.json 的 buildDirectory 必须是 static-site');
  }
  return config;
}

function isSourceOrRepoRoot(dir) {
  return (
    fs.existsSync(path.join(dir, 'data', 'store.json')) ||
    fs.existsSync(path.join(dir, 'src', 'app', 'admin')) ||
    fs.existsSync(path.join(dir, 'src', 'app', 'api')) ||
    fs.existsSync(path.join(dir, 'web', 'data', 'store.json')) ||
    fs.existsSync(path.join(dir, 'web', 'src', 'app', 'admin')) ||
    (fs.existsSync(path.join(dir, 'static-site', 'index.html')) &&
      fs.existsSync(path.join(dir, 'web', 'package.json')))
  );
}

function walk(dir, onEntry) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    onEntry(fullPath, entry);
    if (entry.isDirectory()) {
      walk(fullPath, onEntry);
    }
  }
}

function safeChild(root, relPosix) {
  const rel = relPosix.replace(/^\/+/, '');
  if (!rel || rel.split('/').some((part) => part === '' || part === '.' || part === '..')) {
    return null;
  }
  const resolved = path.resolve(root, rel);
  const rootResolved = path.resolve(root);
  if (resolved !== rootResolved && !resolved.startsWith(rootResolved + path.sep)) {
    return null;
  }
  return resolved;
}

function push(errors, code, message) {
  errors.push({ code, message });
}

function verifyLegacyShell(html, target) {
  const problems = [];
  if (Buffer.byteLength(html) > LEGACY_SHELL_MAX_BYTES || LEGACY_UI_RE.test(html)) {
    problems.push('含旧移动版页面内容');
  }
  if (!html.includes(`<meta http-equiv="refresh" content="0; url=${target}">`)) {
    problems.push(`缺少指向 ${target} 的 meta refresh`);
  }
  if (!html.includes(`window.location.replace("${target}"`)) {
    problems.push(`缺少指向 ${target} 的 location.replace`);
  }
  if (!html.includes(`<link rel="canonical" href="${target}">`)) {
    problems.push(`缺少指向 ${target} 的 canonical`);
  }
  return problems;
}

function verifyLegacyMobileRedirects(root, redirects, errors) {
  const expected = new Set();
  for (const [legacy, target] of redirects) {
    const rel = `${legacy}/index.html`;
    expected.add(rel);
    const filePath = safeChild(root, rel);
    if (!filePath || !fs.existsSync(filePath)) {
      push(errors, 'MISSING_REDIRECT', `缺少旧 /m 跳转壳页 ${rel}`);
      continue;
    }
    for (const problem of verifyLegacyShell(fs.readFileSync(filePath, 'utf8'), target)) {
      push(errors, 'INVALID_REDIRECT', `${rel} ${problem}`);
    }
    const targetPage = safeChild(root, `${target}index.html`);
    if (!targetPage || !fs.existsSync(targetPage)) {
      push(errors, 'INVALID_REDIRECT', `${rel} 的目标 ${target} 不存在`);
    }
  }

  const legacyDir = path.join(root, 'm');
  if (fs.existsSync(legacyDir)) {
    walk(legacyDir, (fullPath, entry) => {
      const rel = path.relative(root, fullPath).split(path.sep).join('/');
      if (entry.isFile() && !expected.has(rel)) {
        push(errors, 'INVALID_REDIRECT', `m 目录含多余文件 ${rel}`);
      }
    });
  }

  const notFound = path.join(root, '404.html');
  if (!fs.existsSync(notFound) || !fs.readFileSync(notFound, 'utf8').includes('data-legacy-mobile-fallback')) {
    push(errors, 'MISSING_REDIRECT', '404.html 缺少 /m/* 兜底跳转');
  }
}

const SITE_NAME = 'Moyu Weekly';

// 旧品牌词与旧暖橙色以转义/数值形式保存，避免校验脚本本身成为残留。
const LEGACY_BRAND_WORDS = ['\u5b81\u6ce2\u94f6\u884c', '\u4f53\u9a8c\u8bbe\u8ba1\u4e2d\u5fc3', ['bank', 'of', ['nin', 'gbo'].join('')].join(' ')];
const LEGACY_BRAND_ABBR = ['nb', 'cb'].join('');
const LEGACY_BRAND_RE = new RegExp(
  [...LEGACY_BRAND_WORDS, `(?<![a-z0-9])${LEGACY_BRAND_ABBR}(?![a-z0-9])`].join('|'),
  'i',
);
const LEGACY_WARM_COLORS = [
  16754223,
  15045930,
  9064712,
  16774890,
  16765847,
].map((value) => [value >> 16, (value >> 8) & 255, value & 255]);
const LEGACY_WARM_RE = new RegExp(
  LEGACY_WARM_COLORS.map(
    (rgb) =>
      `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}(?![0-9a-f])|` +
      `(?<![0-9])${rgb.join('(?:\\s*,\\s*|\\s+)')}(?![0-9])`,
  ).join('|'),
  'i',
);
const BRAND_SCAN_RE = /\.(?:html|txt|css|js|mjs|json|md|svg|xml|webmanifest|csv|py|ya?ml)$/i;

function decodeUnicodeEscapes(text) {
  return text.includes('\\u')
    ? text.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    : text;
}

function findLegacyBrand(text) {
  const decoded = decodeUnicodeEscapes(text);
  const problems = [];
  const word = decoded.match(LEGACY_BRAND_RE);
  if (word) problems.push({ code: 'LEGACY_BRAND', hit: word[0] });
  const color = decoded.match(LEGACY_WARM_RE);
  if (color) problems.push({ code: 'LEGACY_COLOR', hit: color[0] });
  return problems;
}

/** 读取 zip 中央目录，返回文本条目内容。 */
function readZipTextEntries(buffer) {
  let end = buffer.length - 22;
  while (end >= 0 && buffer.readUInt32LE(end) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('不是有效的 zip');
  const entries = [];
  const count = buffer.readUInt16LE(end + 10);
  let offset = buffer.readUInt32LE(end + 16);
  for (let i = 0; i < count; i += 1) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) throw new Error('zip 目录损坏');
    const method = buffer.readUInt16LE(offset + 10);
    const size = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const local = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLength);
    offset += 46 + nameLength + extraLength + commentLength;
    let text = '';
    if (BRAND_SCAN_RE.test(name)) {
      const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
      const raw = buffer.subarray(start, start + size);
      if (method !== 0 && method !== 8) throw new Error(`不支持的 zip 压缩方式 ${method}`);
      text = (method === 8 ? zlib.inflateRawSync(raw) : raw).toString('utf8');
    }
    entries.push({ name, text });
  }
  return entries;
}

function verifyBrand(root, errors) {
  const check = (rel, text) => {
    for (const { code, hit } of findLegacyBrand(`${rel}\n${text}`)) {
      push(errors, code, `${rel} 含${code === 'LEGACY_BRAND' ? '旧品牌' : '旧暖橙色'}残留: ${hit}`);
    }
  };
  walk(root, (fullPath, entry) => {
    if (!entry.isFile()) return;
    const rel = path.relative(root, fullPath).split(path.sep).join('/');
    if (BRAND_SCAN_RE.test(entry.name)) {
      check(rel, fs.readFileSync(fullPath, 'utf8'));
      return;
    }
    check(rel, '');
    if (entry.name.toLowerCase().endsWith('.zip')) {
      try {
        for (const item of readZipTextEntries(fs.readFileSync(fullPath))) {
          check(`${rel}!${item.name}`, item.text);
        }
      } catch (error) {
        push(errors, 'MISSING_ASSET', `资源包无法读取 ${rel}: ${error.message}`);
      }
    }
  });

  const home = path.join(root, 'index.html');
  if (!fs.existsSync(home) || !decodeUnicodeEscapes(fs.readFileSync(home, 'utf8')).includes(SITE_NAME)) {
    push(errors, 'MISSING_BRAND', `首页缺少「${SITE_NAME}」`);
  }
}

// iOS Safari 会把斜向 Unicode 箭头渲染成彩色 Emoji，公开站行动点必须用内联 SVG。
// 这里一律写成转义，避免校验脚本自身命中。
const DIAGONAL_ARROWS = ['\u2196', '\u2197', '\u2198', '\u2199'];
const DIAGONAL_ARROW_RE = /[\u2196-\u2199]/g;
const ARROW_ENTITIES = {
  nwarr: '\u2196',
  nearr: '\u2197',
  searr: '\u2198',
  swarr: '\u2199',
  NorthWestArrow: '\u2196',
  NorthEastArrow: '\u2197',
  SouthEastArrow: '\u2198',
  SouthWestArrow: '\u2199',
  UpperLeftArrow: '\u2196',
  UpperRightArrow: '\u2197',
  LowerRightArrow: '\u2198',
  LowerLeftArrow: '\u2199',
};
const ARROW_ENTITY_RE = new RegExp(`&(${Object.keys(ARROW_ENTITIES).join('|')});`, 'g');
const ARROW_SOURCE_RE = /\.(?:[cm]?[jt]sx?|css|scss|html|mdx?|svg)$/i;
const ARROW_HINT = '斜向箭头在 iOS Safari 会显示为彩色 Emoji，请改用 web/src/components/v3/V3Arrows.tsx';
const CONTENT_CONTEXT = 4;

function arrowFromCode(code) {
  return code >= 0x2196 && code <= 0x2199 ? String.fromCharCode(code) : null;
}

function decodeArrowEscapes(text) {
  const swap = (radix) => (match, digits) => arrowFromCode(parseInt(digits, radix)) ?? match;
  return text
    .replace(/&#x0*([0-9a-f]{1,6});?/gi, swap(16))
    .replace(/&#0*([0-9]{1,7});?/g, swap(10))
    .replace(ARROW_ENTITY_RE, (_, name) => ARROW_ENTITIES[name])
    .replace(/\\+u\{0*([0-9a-f]{1,6})\}/gi, swap(16))
    .replace(/\\+u([0-9a-f]{4})/gi, swap(16))
    .replace(/\\0{0,2}(219[6-9])(?![0-9a-f])[ \t]?/gi, swap(16));
}

function codePointLabel(char) {
  return `U+${char.charCodeAt(0).toString(16).toUpperCase()}`;
}

function findDiagonalArrows(text) {
  return [...new Set(decodeArrowEscapes(text).match(DIAGONAL_ARROW_RE) ?? [])];
}

function verifySourceArrows(srcRoot, errors) {
  if (!fs.existsSync(srcRoot)) {
    push(errors, 'MISSING_SOURCE', `缺少公开站源码目录 ${srcRoot}`);
    return;
  }
  const visit = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'admin') visit(fullPath);
      } else if (entry.isFile() && ARROW_SOURCE_RE.test(entry.name)) {
        const hits = findDiagonalArrows(fs.readFileSync(fullPath, 'utf8'));
        if (hits.length) {
          const rel = path.relative(srcRoot, fullPath).split(path.sep).join('/');
          push(errors, 'EMOJI_ARROW', `web/src/${rel} 含 ${hits.map(codePointLabel).join(' ')}：${ARROW_HINT}`);
        }
      }
    }
  };
  visit(srcRoot);
}

/** 只保留文字、数字和斜向箭头，抹平空白与 Markdown 标记。 */
function normalizeArrowText(text) {
  return decodeArrowEscapes(text)
    .replace(/&(?:[a-z]+|#x?[0-9a-f]+);/gi, '')
    .replace(/[^\p{L}\p{N}\u2196-\u2199]/gu, '');
}

/** 记录文章、技能正文里每处斜向箭头的前后文，渲染结果中同源的出现予以放行。 */
function collectContentArrows(root) {
  const signatures = [];
  const add = (value) => {
    if (Array.isArray(value)) return value.forEach(add);
    if (value && typeof value === 'object') return Object.values(value).forEach(add);
    if (typeof value !== 'string' || !findDiagonalArrows(value).length) return;
    const text = normalizeArrowText(value.replace(/\]\([^)]*\)/g, ']').replace(/<[^>]+>/g, ''));
    for (const match of text.matchAll(DIAGONAL_ARROW_RE)) {
      signatures.push({
        char: match[0],
        before: text.slice(Math.max(0, match.index - CONTENT_CONTEXT), match.index),
        after: text.slice(match.index + 1, match.index + 1 + CONTENT_CONTEXT),
      });
    }
  };
  const dataDir = path.join(root, 'static-data');
  if (fs.existsSync(dataDir)) {
    walk(dataDir, (fullPath, entry) => {
      if (!entry.isFile() || !entry.name.endsWith('.json')) return;
      const raw = fs.readFileSync(fullPath, 'utf8');
      if (!findDiagonalArrows(raw).length) return;
      try {
        add(JSON.parse(raw));
      } catch {
        // 损坏的数据由清单校验报告。
      }
    });
  }
  return signatures;
}

function isContentArrow(signatures, char, before, after) {
  return signatures.some((sig) => {
    if (sig.char !== char) return false;
    const need = Math.min(2, sig.before.length + sig.after.length);
    if (need === 0) return false;
    let matched = 0;
    if (sig.before && before.endsWith(sig.before)) matched += sig.before.length;
    if (sig.after && after.startsWith(sig.after)) matched += sig.after.length;
    return matched >= need;
  });
}

function findUiArrows(text, signatures) {
  if (!findDiagonalArrows(text).length) return [];
  const normalized = normalizeArrowText(text);
  const hits = new Set();
  for (const { 0: char, index } of normalized.matchAll(DIAGONAL_ARROW_RE)) {
    const before = normalized.slice(Math.max(0, index - CONTENT_CONTEXT), index);
    const after = normalized.slice(index + 1, index + 1 + CONTENT_CONTEXT);
    if (!isContentArrow(signatures, char, before, after)) hits.add(char);
  }
  return [...hits];
}

function findHtmlArrows(html, signatures) {
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  if (!findDiagonalArrows(markup).length) return [];
  const hits = new Set(findUiArrows(markup.replace(/<[^>]*>/g, ''), signatures));
  for (const [tag] of markup.matchAll(/<[^>]*>/g)) {
    for (const [, value] of tag.matchAll(/="([^"]*)"/g)) {
      for (const char of findUiArrows(value, signatures)) hits.add(char);
    }
  }
  return [...hits];
}

function verifyStaticArrows(root, errors) {
  const signatures = collectContentArrows(root);
  walk(root, (fullPath, entry) => {
    if (!entry.isFile()) return;
    const rel = path.relative(root, fullPath).split(path.sep).join('/');
    if (/^(?:static-data|uploads|skills\/packages)\//.test(rel)) return;
    let hits = [];
    if (entry.name.endsWith('.html')) {
      hits = findHtmlArrows(fs.readFileSync(fullPath, 'utf8'), signatures);
    } else if (entry.name.endsWith('.css')) {
      hits = findDiagonalArrows(fs.readFileSync(fullPath, 'utf8'));
    } else if (rel.startsWith('_next/') && entry.name.endsWith('.js')) {
      // 首页、归档、搜索等在客户端渲染，预渲染 HTML 里没有这些行动点。
      hits = findUiArrows(fs.readFileSync(fullPath, 'utf8'), signatures);
    }
    if (hits.length) {
      push(errors, 'EMOJI_ARROW', `${rel} 含 ${hits.map(codePointLabel).join(' ')}：${ARROW_HINT}`);
    }
  });
}

/** 旧快照可以没有 Banner 字段；有字段时必须合法，且首页数据与期次列表一致。 */
function verifyBanners(root, issues, errors) {
  for (const issue of issues) {
    for (const error of validateBanner(issue).errors) {
      push(errors, 'INVALID_BANNER', `期次 ${issue.id} Banner 配置无效: ${error}`);
    }
  }
  const latestPath = path.join(root, 'static-data', 'latest-issue.json');
  if (!fs.existsSync(latestPath)) return;
  const latest = readJson(latestPath).data;
  const listed = latest && issues.find((issue) => issue.id === latest.id);
  if (!listed) return;
  for (const key of ['banner_template', 'banner_config']) {
    if (JSON.stringify(latest[key]) !== JSON.stringify(listed[key])) {
      push(errors, 'INVALID_BANNER', `latest-issue.json 与 issues.json 的 ${key} 不一致`);
    }
  }
}

function loadOgWechatSrc() {
  const seoPath = path.join(REPO_ROOT, 'web', 'src', 'lib', 'seo.ts');
  const text = fs.readFileSync(seoPath, 'utf8');
  const match = text.match(/export const OG_WECHAT_SRC = '(\/og-wechat\.(?:png|jpg))';/);
  if (!match) {
    throw new Error("web/src/lib/seo.ts 必须导出 OG_WECHAT_SRC，值为 '/og-wechat.png' 或 '/og-wechat.jpg'");
  }
  return match[1];
}

const OG_IMAGE_PATH = loadOgWechatSrc();
const OG_IMAGE_NAME = OG_IMAGE_PATH.slice(1);
const OG_IMAGE_ABS = `https://design-weekly.apps.grok.bot${OG_IMAGE_PATH}`;
const OG_IMAGE_MAX_BYTES = 65536;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_SOF_MARKERS = new Set([0xc0, 0xc1, 0xc2]);
const SHARE_CARD_FIXED_PAGES = [
  'index.html',
  'archive/index.html',
  'about/index.html',
  'skills/index.html',
];
const SHARE_THUMB_RE = new RegExp(
  `<img\\b[^>]*\\bsrc=["']${OG_IMAGE_PATH.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`,
  'i',
);

function readPngIhdr(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 24) return null;
  if (!buffer.subarray(0, 8).equals(PNG_MAGIC)) return null;
  if (buffer.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { format: 'png', width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function readJpegSofSize(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return null;
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 3 < buffer.length) {
    if (buffer[offset] !== 0xff) return null;
    while (offset < buffer.length && buffer[offset] === 0xff) offset += 1;
    if (offset >= buffer.length) return null;
    const marker = buffer[offset];
    offset += 1;
    if (marker === 0xd9 || marker === 0xda) return null;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue;
    if (offset + 1 >= buffer.length) return null;
    const length = buffer.readUInt16BE(offset);
    if (length < 2 || offset + length > buffer.length) return null;
    if (JPEG_SOF_MARKERS.has(marker)) {
      if (length < 7) return null;
      return {
        format: 'jpeg',
        height: buffer.readUInt16BE(offset + 3),
        width: buffer.readUInt16BE(offset + 5),
      };
    }
    offset += length;
  }
  return null;
}

function readShareImageSize(buffer) {
  return readPngIhdr(buffer) ?? readJpegSofSize(buffer);
}

function extractTagBlock(html, tag) {
  const match = html.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
  return match ? match[1] : '';
}

function parseMetaTags(html) {
  const metas = [];
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = {};
    for (const [, key, value] of tag.matchAll(/([^\s=/>]+)\s*=\s*["']([^"']*)["']/g)) {
      attrs[key.toLowerCase()] = value;
    }
    metas.push(attrs);
  }
  return metas;
}

function metaContents(metas, key, value) {
  return metas
    .filter((attrs) => attrs[key] === value)
    .map((attrs) => (attrs.content ?? '').trim())
    .filter(Boolean);
}

function firstDetailPage(root, relDir, skip = new Set()) {
  const dir = path.join(root, relDir);
  if (!fs.existsSync(dir)) return null;
  const name = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !skip.has(entry.name))
    .map((entry) => entry.name)
    .sort()
    .find((entry) => fs.existsSync(path.join(dir, entry, 'index.html')));
  return name ? `${relDir}/${name}/index.html` : null;
}

function verifyOgImage(root, errors) {
  const filePath = path.join(root, OG_IMAGE_NAME);
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    push(errors, 'MISSING_OG_IMAGE', `缺少分享图 ${OG_IMAGE_NAME}`);
    return;
  }
  const body = fs.readFileSync(filePath);
  if (body.length > OG_IMAGE_MAX_BYTES) {
    push(errors, 'INVALID_OG_IMAGE', `${OG_IMAGE_NAME} 体积 ${body.length} 必须 <= ${OG_IMAGE_MAX_BYTES} bytes`);
  }
  const size = readShareImageSize(body);
  if (!size) {
    push(errors, 'INVALID_OG_IMAGE', `${OG_IMAGE_NAME} 不是合法 PNG 或 JPEG`);
    return;
  }
  if (size.width !== 600 || size.height !== 600) {
    push(errors, 'INVALID_OG_IMAGE', `${OG_IMAGE_NAME} 尺寸 ${size.width}x${size.height}，期望 600x600`);
  }
}

function verifySharePage(rel, html, errors) {
  const head = extractTagBlock(html, 'head');
  const body = extractTagBlock(html, 'body');
  if (!head) {
    push(errors, 'INVALID_OG_CARD', `${rel} 缺少 <head>`);
    return;
  }
  const metas = parseMetaTags(head);
  const ogImages = metaContents(metas, 'property', 'og:image');
  const twitterImages = metaContents(metas, 'name', 'twitter:image');
  const twitterCards = metaContents(metas, 'name', 'twitter:card');
  const ogTitles = metaContents(metas, 'property', 'og:title');
  const ogDescriptions = metaContents(metas, 'property', 'og:description');
  if (!ogImages.includes(OG_IMAGE_ABS)) {
    push(errors, 'INVALID_OG_CARD', `${rel} 的 og:image 必须是 ${OG_IMAGE_ABS}`);
  }
  if (!twitterImages.includes(OG_IMAGE_ABS)) {
    push(errors, 'INVALID_OG_CARD', `${rel} 的 twitter:image 必须是 ${OG_IMAGE_ABS}`);
  }
  if (!twitterCards.includes('summary')) {
    push(errors, 'INVALID_OG_CARD', `${rel} 的 twitter:card 必须是 summary`);
  }
  if (!ogTitles.length) {
    push(errors, 'INVALID_OG_CARD', `${rel} 缺少非空 og:title`);
  }
  if (!ogDescriptions.length) {
    push(errors, 'INVALID_OG_CARD', `${rel} 缺少非空 og:description`);
  }
  if (!SHARE_THUMB_RE.test(body || html)) {
    push(errors, 'INVALID_OG_CARD', `${rel} 的 <body> 缺少微信首图兜底 <img src="${OG_IMAGE_PATH}">`);
  }
}

function verifyShareCards(root, errors) {
  verifyOgImage(root, errors);
  const pages = [...SHARE_CARD_FIXED_PAGES];
  const samples = [
    ['weekly', firstDetailPage(root, 'weekly', new Set(['current']))],
    ['article', firstDetailPage(root, 'article')],
    ['skills', firstDetailPage(root, 'skills', new Set(['packages']))],
  ];
  for (const [kind, rel] of samples) {
    if (!rel) {
      push(errors, 'INVALID_OG_CARD', `缺少可抽检的 ${kind} 详情页`);
      continue;
    }
    pages.push(rel);
  }
  for (const rel of pages) {
    const filePath = safeChild(root, rel);
    if (!filePath || !fs.existsSync(filePath)) {
      push(errors, 'INVALID_OG_CARD', `缺少分享卡抽检页 ${rel}`);
      continue;
    }
    verifySharePage(rel, fs.readFileSync(filePath, 'utf8'), errors);
  }
}

function verifyPublishDir(dir) {
  const errors = [];
  const resolved = path.resolve(dir);
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
    push(errors, 'MISSING_DIR', `发布目录不存在: ${resolved}`);
    return { ok: false, errors, summary: null };
  }
  if (isSourceOrRepoRoot(resolved)) {
    push(
      errors,
      'REPO_ROOT',
      `拒绝把 ${resolved} 当作站点根。其中含有后台、API 或 data/store.json。Cloudflare Build directory 必须是 static-site。`,
    );
    return { ok: false, errors, summary: null };
  }

  walk(resolved, (fullPath, entry) => {
    if (entry.isSymbolicLink()) {
      push(errors, 'SYMLINK', `发布目录不允许符号链接: ${path.relative(resolved, fullPath)}`);
      return;
    }
    if (entry.isDirectory() && FORBIDDEN_DIR_NAMES.has(entry.name)) {
      push(errors, 'FORBIDDEN_PATH', `发布目录含禁止目录 ${entry.name}: ${path.relative(resolved, fullPath)}`);
    }
    if (entry.isFile()) {
      if (entry.name === 'store.json') {
        push(errors, 'FORBIDDEN_PATH', `发布目录含数据文件 store.json: ${path.relative(resolved, fullPath)}`);
      }
      if (SECRET_FILE_RE.test(entry.name)) {
        push(errors, 'FORBIDDEN_PATH', `发布目录含凭据文件: ${path.relative(resolved, fullPath)}`);
      }
      if (entry.name.endsWith('.html') && LEGACY_LINK_RE.test(fs.readFileSync(fullPath, 'utf8'))) {
        push(errors, 'LEGACY_LINK', `页面仍链接到旧 /m: ${path.relative(resolved, fullPath)}`);
      }
    }
  });

  verifyBrand(resolved, errors);
  verifyStaticArrows(resolved, errors);
  verifyShareCards(resolved, errors);

  const manifestPath = path.join(resolved, 'static-data', 'manifest.json');
  const issuesPath = path.join(resolved, 'static-data', 'issues.json');
  const skillsPath = path.join(resolved, 'static-data', 'skills.json');
  const searchPath = path.join(resolved, 'static-data', 'search-index.json');
  for (const filePath of [manifestPath, issuesPath, skillsPath, searchPath]) {
    if (!fs.existsSync(filePath)) {
      push(errors, 'MISSING_MANIFEST', `缺少 ${path.relative(resolved, filePath)}`);
    }
  }
  if (errors.some((error) => error.code === 'MISSING_MANIFEST' || error.code === 'REPO_ROOT')) {
    return { ok: false, errors, summary: null };
  }

  const manifest = readJson(manifestPath);
  const issues = readJson(issuesPath).data ?? [];
  const skills = readJson(skillsPath).data ?? [];
  const search = readJson(searchPath);
  const articles = (search.articles ?? []).map((item) => item.article).filter(Boolean);

  for (const issue of issues) {
    if (issue.status !== 'published') {
      push(errors, 'UNPUBLISHED', `期次 ${issue.id} 状态为 ${issue.status}，不能进入发布目录`);
    }
  }
  for (const article of articles) {
    if (article.status !== 'published') {
      push(errors, 'UNPUBLISHED', `文章 ${article.id} 状态为 ${article.status}，不能进入发布目录`);
    }
  }

  verifyBanners(resolved, issues, errors);

  const issueIds = issues.map((issue) => issue.id);
  const articleIds = articles.map((article) => article.id);
  const skillIds = skills.map((skill) => skill.id);
  if (new Set(issueIds).size !== issueIds.length) {
    push(errors, 'COUNT_MISMATCH', '期次 id 重复');
  }
  if (new Set(articleIds).size !== articleIds.length) {
    push(errors, 'COUNT_MISMATCH', '文章 id 重复');
  }
  if (new Set(skillIds).size !== skillIds.length) {
    push(errors, 'COUNT_MISMATCH', '技能 id 重复');
  }
  if (issues.length !== manifest.published_issues) {
    push(errors, 'COUNT_MISMATCH', `期次 ${issues.length} 与清单 ${manifest.published_issues} 不一致`);
  }
  if (articles.length !== manifest.published_articles) {
    push(errors, 'COUNT_MISMATCH', `文章 ${articles.length} 与清单 ${manifest.published_articles} 不一致`);
  }
  if (skills.length !== manifest.skills) {
    push(errors, 'COUNT_MISMATCH', `技能 ${skills.length} 与清单 ${manifest.skills} 不一致`);
  }

  const detailDir = path.join(resolved, 'static-data', 'skills');
  const detailFiles = fs.existsSync(detailDir)
    ? fs.readdirSync(detailDir).filter((name) => name.endsWith('.json'))
    : [];
  if (detailFiles.length !== skills.length) {
    push(errors, 'COUNT_MISMATCH', `技能详情 ${detailFiles.length} 与技能列表 ${skills.length} 不一致`);
  }

  const routes = [...FIXED_ROUTES];
  const redirects = [...LEGACY_MOBILE_PAGES];
  for (const id of issueIds) {
    routes.push(`weekly/${id}/index.html`);
    redirects.push([`m/weekly/${id}`, `/weekly/${id}/`], [`m/issues/${id}`, `/weekly/${id}/`]);
  }
  for (const id of articleIds) {
    routes.push(`article/${id}/index.html`);
    redirects.push([`m/article/${id}`, `/article/${id}/`]);
  }
  for (const id of skillIds) {
    if (id !== 'packages') redirects.push([`m/skills/${id}`, `/skills/${id}/`]);
  }
  verifyLegacyMobileRedirects(resolved, redirects, errors);
  for (const rel of routes) {
    const filePath = safeChild(resolved, rel);
    if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).size < 200) {
      push(errors, 'MISSING_ROUTE', `内页无法直开，缺少 ${rel}`);
    }
  }

  function directoryNames(rel) {
    const dir = path.join(resolved, rel);
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  }
  const weeklyDirs = directoryNames('weekly').filter((name) => name !== 'current').sort();
  const articleDirs = directoryNames('article').sort();
  const expectedIssues = [...issueIds].sort();
  const expectedArticles = [...articleIds].sort();
  if (JSON.stringify(weeklyDirs) !== JSON.stringify(expectedIssues)) {
    push(errors, 'MISSING_ROUTE', `weekly 目录与已发布期次不一致: ${weeklyDirs.join(',')}`);
  }
  if (JSON.stringify(articleDirs) !== JSON.stringify(expectedArticles)) {
    push(errors, 'MISSING_ROUTE', 'article 目录与已发布文章不一致');
  }

  const pdfs = [];
  for (const article of articles) {
    const url = article.attachment?.url;
    if (!url) continue;
    if (!url.startsWith('/uploads/') || !url.toLowerCase().endsWith('.pdf')) {
      push(errors, 'MISSING_ASSET', `文章 ${article.id} 的附件地址不符合已发布 PDF 路径: ${url}`);
      continue;
    }
    const filePath = safeChild(resolved, url);
    if (!filePath || !fs.existsSync(filePath)) {
      push(errors, 'MISSING_ASSET', `缺少 PDF ${url}`);
      continue;
    }
    const body = fs.readFileSync(filePath);
    if (body.length < 5 || body.subarray(0, 4).toString() !== '%PDF') {
      push(errors, 'MISSING_ASSET', `PDF 无效: ${url}`);
      continue;
    }
    pdfs.push({ url, bytes: body.length });
  }

  for (const skill of skills) {
    if (skill.file_path) {
      const filePath = safeChild(resolved, path.posix.join('skills', skill.file_path));
      if (!filePath || !fs.existsSync(filePath)) {
        push(errors, 'MISSING_ASSET', `技能 ${skill.id} 缺少文件 ${skill.file_path}`);
      }
    }
    const detailPath = path.join(detailDir, `${skill.id}.json`);
    if (!fs.existsSync(detailPath)) {
      push(errors, 'MISSING_ASSET', `技能 ${skill.id} 缺少详情 JSON`);
      continue;
    }
    const detail = readJson(detailPath).data ?? {};
    if (detail.has_package || detail.package_path) {
      const packagePath = safeChild(
        resolved,
        path.posix.join('skills', detail.package_path ?? ''),
      );
      if (!detail.package_path || !packagePath || !fs.existsSync(packagePath)) {
        push(errors, 'MISSING_ASSET', `技能 ${skill.id} 缺少资源包 ${detail.package_path}`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    summary: {
      directory: resolved,
      generatedAt: manifest.generated_at,
      publishedIssues: issues.length,
      publishedArticles: articles.length,
      skills: skills.length,
      legacyRedirects: redirects.length,
      pdfs,
    },
  };
}

function requestOnce(port, urlPath) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: '127.0.0.1', port, path: urlPath, method: 'GET' },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            location: res.headers.location,
            body: Buffer.concat(chunks),
            type: res.headers['content-type'] || '',
          });
        });
      },
    );
    req.on('error', reject);
    req.end();
  });
}

async function request(port, urlPath) {
  const first = await requestOnce(port, urlPath);
  if (first.status === 308 && first.location) {
    const next = await requestOnce(port, first.location);
    return { ...next, redirectedFrom: first.status, location: first.location };
  }
  return first;
}

function startFixtureServer(root) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.includes('\0') || pathname.split('/').includes('..')) {
      res.writeHead(400).end();
      return;
    }
    const relative = pathname.replace(/^\/+/, '');
    const candidate = path.resolve(root, relative);
    const rootResolved = path.resolve(root);
    if (candidate !== rootResolved && !candidate.startsWith(rootResolved + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    const indexFile = path.join(candidate, 'index.html');
    if (pathname.endsWith('/index.html') && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      const clean = pathname.slice(0, -'index.html'.length);
      res.writeHead(308, { location: clean + url.search }).end();
      return;
    }
    if (fs.existsSync(indexFile) && fs.statSync(indexFile).isFile()) {
      if (!pathname.endsWith('/')) {
        res.writeHead(308, { location: `${pathname}/${url.search}` }).end();
        return;
      }
      const body = fs.readFileSync(indexFile);
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': body.length });
      res.end(body);
      return;
    }
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      const body = fs.readFileSync(candidate);
      const type = candidate.endsWith('.pdf')
        ? 'application/pdf'
        : candidate.endsWith('.json')
          ? 'application/json'
          : 'application/octet-stream';
      res.writeHead(200, { 'content-type': type, 'content-length': body.length });
      res.end(body);
      return;
    }
    res.writeHead(404, { 'content-length': 0 });
    res.end();
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function httpCheck(dir, summary) {
  const errors = [];
  const server = await startFixtureServer(dir);
  const port = server.address().port;
  try {
    const home = await request(port, '/');
    if (home.status !== 200 || !home.body.includes(Buffer.from(SITE_NAME))) {
      push(errors, 'HTTP', `首页直开失败: ${home.status}`);
    }
    const checks = ['/archive/', '/skills/', '/weekly/issue-1/', '/weekly/issue-5/'];
    const redirectChecks = [...LEGACY_MOBILE_PAGES, ['m/weekly/issue-1', '/weekly/issue-1/']];
    const firstArticle = fs.readdirSync(path.join(dir, 'article')).find((name) => name.startsWith('art-'));
    if (firstArticle) {
      checks.push(`/article/${firstArticle}/`);
      redirectChecks.push([`m/article/${firstArticle}`, `/article/${firstArticle}/`]);
    }
    const firstSkill = fs
      .readdirSync(path.join(dir, 'skills'))
      .find((name) => fs.existsSync(path.join(dir, 'skills', name, 'index.html')));
    if (firstSkill) redirectChecks.push([`m/skills/${firstSkill}`, `/skills/${firstSkill}/`]);
    for (const [legacy, target] of redirectChecks) {
      const shell = await request(port, `/${legacy}`);
      const problems =
        shell.status === 200 ? verifyLegacyShell(shell.body.toString('utf8'), target) : [`HTTP ${shell.status}`];
      if (problems.length) {
        push(errors, 'HTTP', `/${legacy} 跳转壳页无效: ${problems.join('；')}`);
        continue;
      }
      const landing = await request(port, target);
      if (landing.status !== 200) {
        push(errors, 'HTTP', `/${legacy} 的目标 ${target} 无法打开: ${landing.status}`);
      }
    }
    for (const route of checks) {
      const response = await request(port, route);
      if (response.status !== 200 || response.type.includes('text/html') === false) {
        push(errors, 'HTTP', `${route} 直开失败: ${response.status}`);
      }
    }
    const noslash = await request(port, '/weekly/issue-1');
    if (noslash.status !== 200 || noslash.redirectedFrom !== 308) {
      push(errors, 'HTTP', `无斜杠路径应 308 到可打开的内页，实际 ${noslash.redirectedFrom ?? noslash.status}`);
    }
    const ogImage = await request(port, OG_IMAGE_PATH);
    const ogSize = ogImage.status === 200 ? readShareImageSize(ogImage.body) : null;
    if (
      ogImage.status !== 200 ||
      !ogSize ||
      ogSize.width !== 600 ||
      ogSize.height !== 600 ||
      ogImage.body.length > OG_IMAGE_MAX_BYTES
    ) {
      push(errors, 'HTTP', `分享图 ${OG_IMAGE_PATH} 直开失败: ${ogImage.status}`);
    }
    const manifest = await request(port, '/static-data/manifest.json');
    if (manifest.status !== 200) {
      push(errors, 'HTTP', '清单 JSON 无法直开');
    } else {
      const parsed = JSON.parse(manifest.body.toString('utf8'));
      if (
        parsed.published_issues !== summary.publishedIssues ||
        parsed.published_articles !== summary.publishedArticles ||
        parsed.skills !== summary.skills
      ) {
        push(errors, 'HTTP', '直开的清单与统计不一致');
      }
    }
    for (const pdf of summary.pdfs) {
      const response = await request(port, pdf.url);
      if (response.status !== 200 || response.body.subarray(0, 4).toString() !== '%PDF') {
        push(errors, 'HTTP', `PDF 直开失败 ${pdf.url}: ${response.status}`);
      }
    }
    for (const blocked of ['/admin/', '/api/issues', '/web/data/store.json', '/README.md', '/data/store.json']) {
      const response = await request(port, blocked);
      if (response.status !== 404) {
        push(errors, 'HTTP', `${blocked} 应不可访问，实际 ${response.status}`);
      }
    }
  } finally {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
  return errors;
}

function printResult(result) {
  if (result.summary) {
    const pdfBytes = result.summary.pdfs.reduce((sum, pdf) => sum + pdf.bytes, 0);
    console.log(
      `[pages-publish] ${result.summary.generatedAt} issues=${result.summary.publishedIssues} articles=${result.summary.publishedArticles} skills=${result.summary.skills} pdfs=${result.summary.pdfs.length} pdf_bytes=${pdfBytes} legacy_redirects=${result.summary.legacyRedirects}`,
    );
  }
  for (const error of result.errors) {
    console.error(`[pages-publish] ${error.code} ${error.message}`);
  }
}

async function runDir(dir, { http: doHttp, expectReject }) {
  const result = verifyPublishDir(dir);
  if (!expectReject) {
    verifySourceArrows(path.join(REPO_ROOT, 'web', 'src'), result.errors);
    result.ok = result.errors.length === 0;
  }
  if (result.ok && doHttp) {
    result.errors.push(...(await httpCheck(dir, result.summary)));
    result.ok = result.errors.length === 0;
  }
  printResult(result);
  if (expectReject) {
    if (result.ok || !result.errors.some((error) => error.code === 'REPO_ROOT' || error.code === 'FORBIDDEN_PATH' || error.code === 'UNPUBLISHED')) {
      console.error('[pages-publish] 预期目录被拒绝，但校验通过了');
      return 1;
    }
    console.log('[pages-publish] 已按预期拒绝该目录');
    return 0;
  }
  return result.ok ? 0 : 1;
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(value));
}

async function selfTest() {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-publish-'));
  const failures = [];
  try {
    const repoCode = await runDir(REPO_ROOT, { http: false, expectReject: true });
    if (repoCode !== 0) failures.push('仓库根应被拒绝');

    const webCode = await runDir(path.join(REPO_ROOT, 'web'), { http: false, expectReject: true });
    if (webCode !== 0) failures.push('web 源码目录应被拒绝');

    const draftRoot = path.join(temp, 'draft');
    writeJson(path.join(draftRoot, 'static-data', 'manifest.json'), {
      generated_at: '2026-11-11T00:00:00.000Z',
      published_issues: 1,
      published_articles: 1,
      skills: 0,
    });
    writeJson(path.join(draftRoot, 'static-data', 'issues.json'), {
      data: [{ id: 'issue-1', status: 'draft' }],
    });
    writeJson(path.join(draftRoot, 'static-data', 'skills.json'), { data: [] });
    writeJson(path.join(draftRoot, 'static-data', 'search-index.json'), {
      articles: [{ article: { id: 'art-1', status: 'candidate' } }],
      skills: [],
    });
    fs.writeFileSync(path.join(draftRoot, 'index.html'), '<html>x</html>');
    const draftCode = await runDir(draftRoot, { http: false, expectReject: true });
    if (draftCode !== 0) failures.push('草稿和候选稿应被拒绝');

    const secretRoot = path.join(temp, 'secret');
    fs.mkdirSync(secretRoot, { recursive: true });
    fs.writeFileSync(path.join(secretRoot, 'index.html'), '<html>x</html>');
    fs.writeFileSync(path.join(secretRoot, '.env'), 'TOKEN=nope\n');
    const secret = verifyPublishDir(secretRoot);
    if (!secret.errors.some((error) => error.code === 'FORBIDDEN_PATH')) {
      failures.push('凭据文件应被拒绝');
    }

    const storeRoot = path.join(temp, 'store');
    fs.mkdirSync(path.join(storeRoot, 'data'), { recursive: true });
    fs.writeFileSync(path.join(storeRoot, 'index.html'), '<html>x</html>');
    fs.writeFileSync(path.join(storeRoot, 'data', 'store.json'), '{"articles":[]}');
    const store = verifyPublishDir(storeRoot);
    if (!store.errors.some((error) => error.code === 'REPO_ROOT' || error.code === 'FORBIDDEN_PATH')) {
      failures.push('store.json 应被拒绝');
    }

    const legacyRoot = path.join(temp, 'legacy');
    const shell =
      '<link rel="canonical" href="/archive/"><script>window.location.replace("/archive/");</script>' +
      '<meta http-equiv="refresh" content="0; url=/archive/">';
    fs.mkdirSync(path.join(legacyRoot, 'm', 'archive'), { recursive: true });
    fs.mkdirSync(path.join(legacyRoot, 'archive'), { recursive: true });
    fs.writeFileSync(path.join(legacyRoot, 'archive', 'index.html'), '<html>archive</html>');
    fs.writeFileSync(path.join(legacyRoot, '404.html'), '<script data-legacy-mobile-fallback></script>');
    const legacyCodes = (body, redirects = [['m/archive', '/archive/']]) => {
      fs.writeFileSync(path.join(legacyRoot, 'm', 'archive', 'index.html'), body);
      const errors = [];
      verifyLegacyMobileRedirects(legacyRoot, redirects, errors);
      return errors.map((error) => error.code);
    };
    if (legacyCodes(shell).length) failures.push('合规的 /m 跳转壳页应通过');
    if (!legacyCodes('<div class="ios-app">旧移动版</div>').includes('INVALID_REDIRECT')) {
      failures.push('残留的旧移动版页面应被拒绝');
    }
    if (!legacyCodes(shell.replaceAll('/archive/', '/')).includes('INVALID_REDIRECT')) {
      failures.push('目标错误的 /m 跳转壳页应被拒绝');
    }
    if (!legacyCodes(shell, [['m/archive', '/archive/'], ['m/about', '/about/']]).includes('MISSING_REDIRECT')) {
      failures.push('缺失的 /m 跳转壳页应被拒绝');
    }
    fs.writeFileSync(path.join(legacyRoot, 'm', 'index.txt'), 'stale');
    if (!legacyCodes(shell).includes('INVALID_REDIRECT')) failures.push('m 目录多余文件应被拒绝');
    fs.writeFileSync(path.join(legacyRoot, 'index.html'), '<a href="/m/">移动版</a>');
    if (!verifyPublishDir(legacyRoot).errors.some((error) => error.code === 'LEGACY_LINK')) {
      failures.push('指向旧 /m 的站内链接应被拒绝');
    }

    const brandRoot = path.join(temp, 'brand');
    fs.mkdirSync(brandRoot, { recursive: true });
    const brandCodes = (body) => {
      fs.writeFileSync(path.join(brandRoot, 'index.html'), body);
      const errors = [];
      verifyBrand(brandRoot, errors);
      return errors.map((error) => error.code);
    };
    const brandedHome = `<html style="color:#3276f9">${SITE_NAME}</html>`;
    if (brandCodes(brandedHome).length) failures.push('新品牌首页应通过');
    if (!brandCodes('<html>x</html>').includes('MISSING_BRAND')) failures.push('首页缺少新品牌名应被拒绝');
    for (const word of [...LEGACY_BRAND_WORDS, LEGACY_BRAND_ABBR.toUpperCase()]) {
      if (!brandCodes(brandedHome + word).includes('LEGACY_BRAND')) failures.push('旧品牌词应被拒绝');
    }
    for (const rgb of LEGACY_WARM_COLORS) {
      const hex = `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
      for (const color of [hex, `rgba(${rgb.join(', ')}, 0.2)`, `rgba(${rgb.join(',')},.2)`]) {
        if (!brandCodes(brandedHome + color).includes('LEGACY_COLOR')) failures.push('旧暖橙色应被拒绝');
      }
    }
    const legacyAsset = path.join(brandRoot, `${LEGACY_BRAND_ABBR}-logo.png`);
    fs.writeFileSync(legacyAsset, 'x');
    if (!brandCodes(brandedHome).includes('LEGACY_BRAND')) failures.push('旧品牌资源文件应被拒绝');
    fs.rmSync(legacyAsset);
    fs.writeFileSync(path.join(brandRoot, 'broken.zip'), 'not a zip');
    if (!brandCodes(brandedHome).includes('MISSING_ASSET')) failures.push('损坏的资源包应被拒绝');

    const arrowSrc = path.join(temp, 'arrow-src');
    const writeFixture = (root, rel, body) => {
      fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
      fs.writeFileSync(path.join(root, rel), body);
    };
    const sourceArrowCodes = (rel, body) => {
      writeFixture(arrowSrc, rel, body);
      const errors = [];
      verifySourceArrows(arrowSrc, errors);
      fs.rmSync(path.join(arrowSrc, rel));
      return errors.map((error) => error.code);
    };
    const [nw, ne, se, sw] = DIAGONAL_ARROWS;
    writeFixture(arrowSrc, 'components/v3/V3Arrows.tsx', '<svg fill="none" stroke="currentColor" />');
    writeFixture(arrowSrc, 'app/admin/page.tsx', `<a>后台 ${ne}</a>`);
    writeFixture(arrowSrc, 'components/admin/AdminShell.tsx', `<a>后台 ${ne}</a>`);
    writeJson(path.join(arrowSrc, 'mocks', 'seed.json'), { introduction: `增长 ${ne}` });
    if (sourceArrowCodes('app/about/page.tsx', '<p>需求 \u2192 设计目标</p>').length) {
      failures.push('SVG 箭头、内容流程箭头、/admin 与数据 JSON 应通过');
    }
    for (const char of [ne, nw, se, sw]) {
      if (!sourceArrowCodes('components/Cta.tsx', `<a>阅读全文 ${char}</a>`).includes('EMOJI_ARROW')) {
        failures.push(`源码中的 ${codePointLabel(char)} 应被拒绝`);
      }
    }
    const hex = ne.charCodeAt(0).toString(16);
    const escaped = [
      ['components/Cta.tsx', `<a>阅读全文 ${ne}\uFE0E</a>`],
      ['components/Cta.tsx', `const a = '\\u${hex}';`],
      ['components/Cta.tsx', `const a = '\\u{${hex}}';`],
      ['components/Cta.tsx', `<a>&#x${hex};</a>`],
      ['components/Cta.tsx', `<a>&#${ne.charCodeAt(0)};</a>`],
      ['components/Cta.tsx', '<a>&nearr;</a>'],
      ['app/pc-public-v3.css', `a::after { content: "${ne}"; }`],
      ['app/pc-public-v3.css', `a::after { content: "\\${hex}"; }`],
    ];
    for (const [rel, body] of escaped) {
      if (!sourceArrowCodes(rel, body).includes('EMOJI_ARROW')) failures.push(`${rel} 中的 ${body} 应被拒绝`);
    }

    const arrowRoot = path.join(temp, 'arrow-site');
    const staticArrowCodes = (rel, body) => {
      writeFixture(arrowRoot, rel, body);
      const errors = [];
      verifyStaticArrows(arrowRoot, errors);
      fs.rmSync(path.join(arrowRoot, rel));
      return errors.map((error) => error.code);
    };
    writeJson(path.join(arrowRoot, 'static-data', 'skills', 'demo.json'), {
      data: { content: `## 趋势\n\n**留存率**持续上升${ne}，见[季度报告](https://example.com/report)${se}说明` },
    });
    const contentHtml =
      `<h2>趋势</h2><p><strong>留存率</strong>持续上升<!-- -->${ne}，见<a href="https://example.com/report">季度报告</a>${se}说明</p>` +
      `<script>self.__next_f.push([1,"${nw}"])</script><a>阅读全文<svg aria-hidden="true"></svg></a>`;
    if (staticArrowCodes('skills/demo/index.html', contentHtml).length) {
      failures.push('正文数据中的斜向箭头与 RSC 数据脚本应放行');
    }
    for (const char of DIAGONAL_ARROWS) {
      if (!staticArrowCodes('index.html', `${contentHtml}<a>查看详情 ${char}</a>`).includes('EMOJI_ARROW')) {
        failures.push(`静态页中的 ${codePointLabel(char)} 应被拒绝`);
      }
    }
    const staticCases = [
      ['index.html', '<a aria-label="打开 &nearr;">x</a>'],
      ['_next/static/css/a.css', `a::after{content:"\\${hex}"}`],
      ['_next/static/chunks/a.js', `x={children:"查看详情 \\u${hex}"}`],
    ];
    for (const [rel, body] of staticCases) {
      if (!staticArrowCodes(rel, body).includes('EMOJI_ARROW')) failures.push(`${rel} 中的斜向箭头应被拒绝`);
    }
    writeFixture(arrowRoot, 'index.html', `<a>${ne}</a>`);
    if (!verifyPublishDir(arrowRoot).errors.some((error) => error.code === 'EMOJI_ARROW')) {
      failures.push('发布目录校验应包含斜向箭头门禁');
    }
    const bannerRoot = path.join(temp, 'banner');
    const bannerCodes = (issue, latest = issue) => {
      writeJson(path.join(bannerRoot, 'static-data', 'latest-issue.json'), { data: latest });
      const errors = [];
      verifyBanners(bannerRoot, [issue], errors);
      return errors.map((error) => error.code);
    };
    const bannerIssue = { id: 'issue-7', issue_number: 7, publish_date: '2026-12-31' };
    const specialIssue = { ...bannerIssue, banner_template: 'special-2027', banner_config: { year: 2027 } };
    if (bannerCodes(bannerIssue).length) failures.push('没有 Banner 字段的旧期次应通过');
    if (bannerCodes(specialIssue).length) failures.push('合法的 Banner 配置应通过');
    for (const alias of ['special', 'topic_ai', 'topic_system']) {
      if (bannerCodes({ ...bannerIssue, banner_template: alias }).length) {
        failures.push(`兼容写法 ${alias} 应通过`);
      }
    }
    const guideIssue = (items) => ({
      ...specialIssue,
      editorial_retrospective: { title: '壹 · 回看' },
      editorial_notes: { title: '贰 · 手记' },
      banner_config: { year: 2027, card: { items } },
    });
    if (bannerCodes(guideIssue(['壹 回看 · 复盘', '贰 手记 · 来信'])).length) failures.push('按序对应板块的特刊导览应通过');
    if (!bannerCodes(guideIssue(['贰 手记', '壹 回看'])).includes('INVALID_BANNER')) {
      failures.push('与板块顺序不符的特刊导览应被拒绝');
    }
    if (!bannerCodes({ ...bannerIssue, banner_template: 'unknown' }).includes('INVALID_BANNER')) {
      failures.push('未知 Banner 模板应被拒绝');
    }
    if (!bannerCodes(specialIssue, bannerIssue).includes('INVALID_BANNER')) {
      failures.push('首页数据丢失 Banner 配置应被拒绝');
    }

    const shareRoot = path.join(temp, 'share');
    const shareCodes = () => {
      const errors = [];
      verifyShareCards(shareRoot, errors);
      return errors.map((error) => error.code);
    };
    const shareHtml = (extraHead = '', extraBody = '') =>
      `<!DOCTYPE html><html><head>` +
      `<meta property="og:title" content="Moyu Weekly"/>` +
      `<meta property="og:description" content="Weekly picks"/>` +
      `<meta property="og:image" content="${OG_IMAGE_ABS}"/>` +
      `<meta name="twitter:card" content="summary"/>` +
      `<meta name="twitter:image" content="${OG_IMAGE_ABS}"/>` +
      extraHead +
      `</head><body><img src="${OG_IMAGE_PATH}" width="300" height="300" alt="" class="wechat-share-thumb"/>` +
      extraBody +
      `</body></html>`;
    const writeSharePage = (rel, html = shareHtml()) => {
      fs.mkdirSync(path.dirname(path.join(shareRoot, rel)), { recursive: true });
      fs.writeFileSync(path.join(shareRoot, rel), html);
    };
    fs.mkdirSync(shareRoot, { recursive: true });
    const sourceOg = path.join(REPO_ROOT, 'web', 'public', OG_IMAGE_NAME);
    if (!fs.existsSync(sourceOg)) {
      failures.push(`源分享图 web/public/${OG_IMAGE_NAME} 应存在`);
    } else {
      fs.copyFileSync(sourceOg, path.join(shareRoot, OG_IMAGE_NAME));
    }
    for (const rel of SHARE_CARD_FIXED_PAGES) writeSharePage(rel);
    writeSharePage('weekly/issue-1/index.html');
    writeSharePage('article/art-1/index.html');
    writeSharePage('skills/empathy-map/index.html');
    if (shareCodes().length) failures.push('合规的微信分享卡应通过');
    fs.rmSync(path.join(shareRoot, OG_IMAGE_NAME));
    if (!shareCodes().includes('MISSING_OG_IMAGE')) failures.push('缺少分享图应被拒绝');
    fs.copyFileSync(sourceOg, path.join(shareRoot, OG_IMAGE_NAME));
    fs.appendFileSync(path.join(shareRoot, OG_IMAGE_NAME), Buffer.alloc(OG_IMAGE_MAX_BYTES));
    if (!shareCodes().includes('INVALID_OG_IMAGE')) failures.push('超过体积上限的分享图应被拒绝');
    fs.writeFileSync(
      path.join(shareRoot, OG_IMAGE_NAME),
      Buffer.from(
        '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
        'hex',
      ),
    );
    if (!shareCodes().includes('INVALID_OG_IMAGE')) failures.push('非 600x600 的分享图应被拒绝');
    fs.copyFileSync(sourceOg, path.join(shareRoot, OG_IMAGE_NAME));
    writeSharePage('index.html', shareHtml().replaceAll(OG_IMAGE_ABS, OG_IMAGE_PATH));
    if (!shareCodes().includes('INVALID_OG_CARD')) failures.push('相对路径 og:image 应被拒绝');
    writeSharePage('index.html', shareHtml().replace('content="summary"', 'content="summary_large_image"'));
    if (!shareCodes().includes('INVALID_OG_CARD')) failures.push('twitter:card 非 summary 应被拒绝');
    writeSharePage('index.html', shareHtml().replace(SHARE_THUMB_RE, ''));
    if (!shareCodes().includes('INVALID_OG_CARD')) failures.push('缺少微信首图兜底应被拒绝');
    const jpeg600 = Buffer.from(
      '/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYwLjMxLjEwMgD/2wBDAAgYGBwYHCEhISEhISckJygoKCcnJycoKCgrKyszMzMrKysoKCsrMDAzMzc5NzQ0MzQ5OTw8PEhIRUVUVFdnZ3z/xABNAAEBAAAAAAAAAAAAAAAAAAAABAEBAQEAAAAAAAAAAAAAAAAAAAYHEAEAAAAAAAAAAAAAAAAAAAAAEQEAAAAAAAAAAAAAAAAAAAAA/8AAEQgCWAJYAwEiAAIRAAMRAP/aAAwDAQACEQMRAD8AgAaakwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH/9k=',
      'base64',
    );
    const jpeg1 = Buffer.from(
      '/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYwLjMxLjEwMgD/2wBDAAgEBAQEBAUFBQUFBQYGBgYGBgYGBgYGBgYHBwcICAgHBwcGBgcHCAgICAkJCQgICAgJCQoKCgwMCwsODg4RERT/xABLAAEBAAAAAAAAAAAAAAAAAAAABQEBAAAAAAAAAAAAAAAAAAAACBABAAAAAAAAAAAAAAAAAAAAABEBAAAAAAAAAAAAAAAAAAAAAP/AABEIAAEAAQMBIgACEQADEQD/2gAMAwEAAhEDEQA/AJ4A/j+//9k=',
      'base64',
    );
    writeSharePage('index.html');
    fs.writeFileSync(path.join(shareRoot, OG_IMAGE_NAME), jpeg600);
    if (shareCodes().length) failures.push('合规的 600x600 JPEG 分享图应通过');
    fs.writeFileSync(path.join(shareRoot, OG_IMAGE_NAME), jpeg1);
    if (!shareCodes().includes('INVALID_OG_IMAGE')) failures.push('非 600x600 的 JPEG 分享图应被拒绝');
    fs.writeFileSync(path.join(shareRoot, OG_IMAGE_NAME), Buffer.concat([jpeg600, Buffer.alloc(OG_IMAGE_MAX_BYTES)]));
    if (!shareCodes().includes('INVALID_OG_IMAGE')) failures.push('超过体积上限的 JPEG 分享图应被拒绝');
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
  if (failures.length) {
    for (const failure of failures) console.error(`[pages-publish] SELF_TEST ${failure}`);
    return 1;
  }
  console.log('[pages-publish] self-test passed');
  return 0;
}

function usage() {
  console.log(`用法:
  node scripts/verify-pages-publish.mjs
  node scripts/verify-pages-publish.mjs --dir static-site
  node scripts/verify-pages-publish.mjs --dir . --expect-reject
  node scripts/verify-pages-publish.mjs --self-test`);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help')) {
    usage();
    return 0;
  }
  loadConfig();
  if (args.includes('--self-test')) {
    const selfCode = await selfTest();
    const siteCode = await runDir(path.join(REPO_ROOT, 'static-site'), { http: true, expectReject: false });
    return selfCode || siteCode;
  }
  const expectReject = args.includes('--expect-reject');
  const dirFlag = args.indexOf('--dir');
  const dir = dirFlag >= 0 ? args[dirFlag + 1] : path.join(REPO_ROOT, loadConfig().publishDirectory);
  if (!dir) {
    usage();
    return 1;
  }
  const target = path.resolve(process.cwd(), dir);
  return runDir(target, { http: !expectReject && fs.existsSync(path.join(target, 'index.html')), expectReject });
}

main()
  .then((code) => process.exit(code))
  .catch((error) => {
    console.error(`[pages-publish] ${error.message}`);
    process.exit(1);
  });
