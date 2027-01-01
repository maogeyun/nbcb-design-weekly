#!/usr/bin/env node
// 分享海报端到端验证。
// BASE_URL=http://127.0.0.1:3000 [ARTIFACT_DIR=...] node web/scripts/e2e-share-poster.mjs
// 可选：PLAYWRIGHT_MODULE 指定 playwright 模块路径，CHROME_PATH 指定浏览器。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');

const BASE_URL = process.env.BASE_URL ?? 'http://127.0.0.1:3000';
const ARTIFACT_DIR = process.env.ARTIFACT_DIR;
const CHROME_PATH = process.env.CHROME_PATH ?? (fs.existsSync('/usr/local/bin/google-chrome') ? '/usr/local/bin/google-chrome' : undefined);

const CASES = [
  { name: 'home-en', route: '/', locale: 'en', button: 'Share poster', copy: 'Copy link', download: 'Download PNG' },
  { name: 'article-zh', route: '/article/art-c701/?lang=zh', locale: 'zh', button: '分享海报', copy: '复制链接', download: '下载 PNG' },
  { name: 'skill-ja', route: '/skills/empathy-map/?lang=ja', locale: 'ja', button: 'ポスター共有', copy: 'リンクをコピー', download: 'PNGをダウンロード' },
];

const VIEWPORTS = [
  [1440, 900],
  [390, 844],
  [375, 812],
];

const ALIGN_PAGES = [
  { name: 'home', route: '/', selector: '.v3-cover__actions', shot: 'home' },
  { name: 'weekly', route: '/weekly/issue-7/', selector: '.v3-facts .v3-actions', shot: 'weekly' },
  { name: 'article', route: '/article/art-c701/', selector: '.v2-article-hero__top .v3-actions', shot: 'article' },
  { name: 'skill', route: '/skills/empathy-map/', selector: '.v3-skill-hero .v3-actions', shot: 'skill' },
];

const ALIGN_LOCALES = ['en', 'zh', 'ja'];
const ALIGN_VIEWPORTS = [
  [1440, 900],
  [375, 812],
];
const ALIGN_TOLERANCE = 0.5;

const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
const WECHAT_UA = `${IPHONE_UA} MicroMessenger/8.0.49`;

const SHARE_COPY = {
  en: {
    wechatSave: 'Press and hold the poster above to save it to Photos or send it to friends',
    downloadStarted: 'Download started',
    mobileDownloadHint: "If the download didn't appear, press and hold the poster above to save it",
  },
  zh: {
    wechatSave: '长按上方海报即可保存相册或转发好友',
    downloadStarted: '已开始下载',
    mobileDownloadHint: '若未弹出下载，可长按上方海报保存',
  },
  ja: {
    wechatSave: '上のポスターを長押しすると、写真への保存や友だちへの送信ができます',
    downloadStarted: 'ダウンロードを開始しました',
    mobileDownloadHint: 'ダウンロードが表示されない場合は、上のポスターを長押しして保存できます',
  },
};

const errors = [];
let passed = 0;

const browser = await chromium.launch({
  headless: true,
  ...(CHROME_PATH ? { executablePath: CHROME_PATH } : {}),
});

async function check(name, fn) {
  try {
    await fn();
  } catch (error) {
    console.error(`  FAIL ${name}`);
    throw error;
  }
  passed += 1;
  console.log(`  ok  ${name}`);
}

function attach(page) {
  page.on('pageerror', (error) => errors.push(`${page.url()} ${error.message}`));
  page.on('console', (message) => {
    const text = message.text();
    const url = message.location().url ?? '';
    if (/hydrat|#418|#423|#425/i.test(text)) errors.push(`${page.url()} ${text}`);
    else if (message.type() === 'error' && !/favicon|fonts\.(googleapis|gstatic)\.com/.test(`${text} ${url}`)) {
      errors.push(`${page.url()} ${text} ${url}`);
    } else if (message.type() === 'warning' && /hydrat/i.test(text)) {
      errors.push(`${page.url()} ${text}`);
    }
  });
}

async function open(width, height, extras = {}) {
  const mobile = width < 1024;
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    timezoneId: 'Asia/Shanghai',
    locale: 'en-US',
    isMobile: extras.isMobile ?? mobile,
    hasTouch: extras.hasTouch ?? mobile,
    permissions: ['clipboard-read', 'clipboard-write'],
    acceptDownloads: true,
    ...(extras.userAgent ? { userAgent: extras.userAgent } : {}),
  });
  if (extras.initScript) await context.addInitScript(extras.initScript);
  context.setDefaultTimeout(15000);
  const page = await context.newPage();
  attach(page);
  return page;
}

function shareInitScript(mode) {
  return `(() => {
    window.__posterShareCalls = [];
    window.__posterDownloads = 0;
    const originalClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function patchedClick() {
      if (this.download) window.__posterDownloads += 1;
      return originalClick.apply(this, arguments);
    };
    const canShare = function canShare(data) {
      return Boolean(data && Array.isArray(data.files) && data.files.length > 0);
    };
    const share = async function share(data) {
      window.__posterShareCalls.push({
        fileCount: Array.isArray(data && data.files) ? data.files.length : 0,
        name: data && data.files && data.files[0] ? data.files[0].name : '',
        type: data && data.files && data.files[0] ? data.files[0].type : '',
        size: data && data.files && data.files[0] ? data.files[0].size : 0,
        title: data && data.title ? data.title : '',
      });
      ${mode === 'abort' ? "const error = new Error('cancelled'); error.name = 'AbortError'; throw error;" : ''}
      ${mode === 'fail' ? "throw new Error('share-failed');" : ''}
    };
    Object.defineProperty(Navigator.prototype, 'canShare', { configurable: true, writable: true, value: canShare });
    Object.defineProperty(Navigator.prototype, 'share', { configurable: true, writable: true, value: share });
  })();`;
}

function assertPng900x1440(buffer, label) {
  assert.ok(Buffer.isBuffer(buffer) && buffer.length > 24, `${label}: empty png`);
  assert.deepEqual([...buffer.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], `${label}: not png`);
  assert.equal(buffer.readUInt32BE(16), 900, `${label}: width`);
  assert.equal(buffer.readUInt32BE(20), 1440, `${label}: height`);
}

async function readDownloadPng(download) {
  const filePath = await download.path();
  assert.ok(filePath, 'download path missing');
  return fs.readFileSync(filePath);
}

async function ready(page, locale) {
  await page.waitForFunction(() => document.querySelector('.pc-public-shell'));
  await page.locator('.v2-loading, .v2-skeleton, .v3-home-skeleton').first().waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
  if (locale === 'ja') {
    await page.waitForFunction(() => document.documentElement.lang === 'ja');
    await page.waitForTimeout(600);
  } else {
    await page.waitForTimeout(200);
  }
}

async function noOverflow(page, width) {
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(scrollWidth <= width, `overflow ${scrollWidth} > ${width} at ${page.url()}`);
}

async function waitPoster(page) {
  const dialog = page.locator('.share-poster-dialog');
  await dialog.waitFor({ state: 'visible' });
  await page.waitForFunction(() => {
    const root = document.querySelector('.share-poster-dialog');
    if (!root) return false;
    if (root.getAttribute('aria-busy') === 'true') return false;
    return Boolean(root.querySelector('img.share-poster-dialog__image'));
  }, null, { timeout: 12000 });
  const img = dialog.locator('img.share-poster-dialog__image');
  const src = await img.getAttribute('src');
  assert.ok(src?.startsWith('data:image/png'), `expected data:image/png, got ${src?.slice(0, 32)}`);
  const size = await img.evaluate((node) => ({ w: node.naturalWidth, h: node.naturalHeight }));
  assert.equal(size.w, 900);
  assert.equal(size.h, 1440);
  assert.equal(await dialog.locator('canvas').count(), 0);
  return { dialog, img, src };
}

async function savePng(src, filename) {
  if (!ARTIFACT_DIR || !src) return;
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  const raw = src.replace(/^data:image\/png;base64,/, '');
  fs.writeFileSync(path.join(ARTIFACT_DIR, filename), Buffer.from(raw, 'base64'));
}

async function shot(page, filename) {
  if (!ARTIFACT_DIR) return;
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(ARTIFACT_DIR, filename), fullPage: false });
}

function localeRoute(route, locale) {
  if (locale === 'en') return route;
  return `${route}${route.includes('?') ? '&' : '?'}lang=${locale}`;
}

function round1(value) {
  return Math.round(value * 10) / 10;
}

async function measureActionGroup(page, selector) {
  return page.evaluate((sel) => {
    const root = document.querySelector(sel);
    if (!root) return [];
    return [...root.querySelectorAll(':scope > a.v2-btn, :scope > button.v2-btn')].map((node) => {
      const rect = node.getBoundingClientRect();
      return {
        label: (node.textContent || '').replace(/\s+/g, ' ').trim(),
        height: rect.height,
        top: rect.top,
        bottom: rect.bottom,
        left: rect.left,
        right: rect.right,
      };
    });
  }, selector);
}

function clusterRows(buttons) {
  const rows = [];
  for (const button of buttons) {
    const row = rows.find((items) => Math.abs(items[0].top - button.top) <= ALIGN_TOLERANCE);
    if (row) row.push(button);
    else rows.push([button]);
  }
  return rows;
}

function assertAligned(pageName, locale, width, buttons) {
  assert.ok(buttons.length >= 2, `${pageName} ${locale} ${width}: expected >=2 action buttons, got ${buttons.length}`);
  const heights = buttons.map((item) => item.height);
  const heightDelta = Math.max(...heights) - Math.min(...heights);
  assert.ok(
    heightDelta <= ALIGN_TOLERANCE,
    `${pageName} ${locale} ${width}: height delta ${heightDelta} > ${ALIGN_TOLERANCE} (${heights.map(round1).join(', ')})`,
  );
  for (const row of clusterRows(buttons)) {
    const tops = row.map((item) => item.top);
    const bottoms = row.map((item) => item.bottom);
    const topDelta = Math.max(...tops) - Math.min(...tops);
    const bottomDelta = Math.max(...bottoms) - Math.min(...bottoms);
    assert.ok(topDelta <= ALIGN_TOLERANCE, `${pageName} ${locale} ${width}: top delta ${topDelta} > ${ALIGN_TOLERANCE}`);
    assert.ok(bottomDelta <= ALIGN_TOLERANCE, `${pageName} ${locale} ${width}: bottom delta ${bottomDelta} > ${ALIGN_TOLERANCE}`);
  }
}

function logHeightTable(rows) {
  console.log('\n同组按钮高度表');
  console.log('page | locale | width | buttons | heights | heightΔ | topΔ | bottomΔ');
  for (const row of rows) {
    console.log(
      `${row.page} | ${row.locale} | ${row.width} | ${row.labels} | ${row.heights} | ${row.heightDelta} | ${row.topDelta} | ${row.bottomDelta}`,
    );
  }
}

try {
  for (const item of CASES) {
    const page = await open(1440, 900);
    await check(`${item.name} 打开海报`, async () => {
      await page.goto(BASE_URL + item.route, { waitUntil: 'networkidle' });
      await ready(page, item.locale);
      const trigger = page.getByRole('button', { name: item.button }).first();
      await trigger.waitFor({ state: 'visible' });
      await trigger.click();
      await page.locator('.share-poster-dialog').waitFor({ state: 'visible' });
      assert.equal(await page.locator('.share-poster-dialog').getAttribute('role'), 'dialog');
      assert.equal(await page.locator('.share-poster-dialog').getAttribute('aria-modal'), 'true');
      const { src } = await waitPoster(page);
      await savePng(src, `${item.name}-900x1440.png`);
      await shot(page, `${item.name}-dialog-1440.png`);
      await noOverflow(page, 1440);
    });

    await check(`${item.name} 复制与下载`, async () => {
      const dialog = page.locator('.share-poster-dialog');
      await dialog.getByRole('button', { name: item.copy }).click();
      await page.waitForFunction(
        (label) => document.body.innerText.includes(label) || document.querySelector('.share-poster-live')?.textContent?.includes(label),
        item.locale === 'en' ? 'Link copied' : item.locale === 'zh' ? '链接已复制' : 'リンクをコピーしました',
      );
      const downloadButton = dialog.getByRole('button', { name: item.download });
      assert.equal(await downloadButton.count(), 1);
      assert.equal(await dialog.locator('a.share-poster-dialog__download').count(), 0);
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 8000 }),
        downloadButton.click(),
      ]);
      const suggested = download.suggestedFilename();
      assert.match(suggested, /^moyu-weekly-.+-(en|zh|ja)\.png$/);
      const png = await readDownloadPng(download);
      assertPng900x1440(png, `${item.name} desktop download`);
      await page.waitForFunction(
        (label) => document.body.innerText.includes(label) || document.querySelector('.share-poster-live')?.textContent?.includes(label),
        SHARE_COPY[item.locale].downloadStarted,
      );
    });

    await check(`${item.name} Esc 关闭`, async () => {
      await page.keyboard.press('Escape');
      await page.locator('.share-poster-dialog').waitFor({ state: 'hidden' });
    });

    await page.context().close();
  }

  for (const [width, height] of VIEWPORTS) {
    const page = await open(width, height);
    await check(`${width} 首页弹窗零溢出`, async () => {
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await ready(page, 'en');
      await noOverflow(page, width);
      await page.getByRole('button', { name: 'Share poster' }).first().click();
      await waitPoster(page);
      await noOverflow(page, width);
      const box = await page.locator('.share-poster-dialog').boundingBox();
      assert.ok(box, 'dialog missing');
      assert.ok(box.x >= -1, `dialog x ${box.x}`);
      assert.ok(box.x + box.width <= width + 1, `dialog overflow ${box.x + box.width} > ${width}`);
      if (width === 1440 || width === 375) {
        await shot(page, `home-en-dialog-${width}.png`);
      }
    });
    await page.context().close();
  }

  {
    const page = await open(1440, 900);
    await check('weekly 入口存在', async () => {
      await page.goto(`${BASE_URL}/weekly/issue-7/`, { waitUntil: 'networkidle' });
      await ready(page, 'en');
      await page.getByRole('button', { name: 'Share poster' }).first().waitFor({ state: 'visible' });
    });
    await page.context().close();
  }

  const heightRows = [];
  for (const [width, height] of ALIGN_VIEWPORTS) {
    for (const locale of ALIGN_LOCALES) {
      for (const item of ALIGN_PAGES) {
        const page = await open(width, height);
        await check(`${item.name} ${locale} ${width} 同组按钮齐平`, async () => {
          await page.goto(BASE_URL + localeRoute(item.route, locale), { waitUntil: 'networkidle' });
          await ready(page, locale);
          const group = page.locator(item.selector).first();
          await group.waitFor({ state: 'visible' });
          await group.scrollIntoViewIfNeeded();
          await noOverflow(page, width);
          const buttons = await measureActionGroup(page, item.selector);
          assertAligned(item.name, locale, width, buttons);
          const heights = buttons.map((button) => button.height);
          const rows = clusterRows(buttons);
          const topDelta = Math.max(
            ...rows.map((row) => Math.max(...row.map((button) => button.top)) - Math.min(...row.map((button) => button.top))),
          );
          const bottomDelta = Math.max(
            ...rows.map((row) => Math.max(...row.map((button) => button.bottom)) - Math.min(...row.map((button) => button.bottom))),
          );
          heightRows.push({
            page: item.name,
            locale,
            width,
            labels: buttons.map((button) => button.label).join(' / '),
            heights: heights.map((value) => value.toFixed(2)).join(', '),
            heightDelta: (Math.max(...heights) - Math.min(...heights)).toFixed(2),
            topDelta: topDelta.toFixed(2),
            bottomDelta: bottomDelta.toFixed(2),
          });
          if (locale === 'en' && (width === 1440 || width === 375)) {
            await shot(page, `${item.shot}-${width}.png`);
          }
        });
        await page.context().close();
      }
    }
  }
  logHeightTable(heightRows);

  {
    const page = await open(375, 812, { userAgent: IPHONE_UA, initScript: shareInitScript('ok') });
    await check('移动端 Web Share 成功不降级', async () => {
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await ready(page, 'en');
      await page.getByRole('button', { name: 'Share poster' }).first().click();
      await waitPoster(page);
      const dialog = page.locator('.share-poster-dialog');
      let downloaded = false;
      page.once('download', () => {
        downloaded = true;
      });
      await dialog.getByRole('button', { name: 'Download PNG' }).click();
      await page.waitForFunction(() => (window.__posterShareCalls || []).length === 1);
      await page.waitForTimeout(600);
      const calls = await page.evaluate(() => window.__posterShareCalls);
      assert.equal(calls.length, 1);
      assert.equal(calls[0].fileCount, 1);
      assert.match(calls[0].name, /^moyu-weekly-.+-en\.png$/);
      assert.equal(calls[0].type, 'image/png');
      assert.ok(calls[0].size > 1000, `share file size ${calls[0].size}`);
      assert.equal(downloaded, false);
      assert.equal(await page.evaluate(() => window.__posterDownloads), 0);
    });
    await page.context().close();
  }

  {
    const page = await open(375, 812, { userAgent: IPHONE_UA, initScript: shareInitScript('abort') });
    await check('移动端 AbortError 不降级', async () => {
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await ready(page, 'en');
      await page.getByRole('button', { name: 'Share poster' }).first().click();
      await waitPoster(page);
      let downloaded = false;
      page.once('download', () => {
        downloaded = true;
      });
      await page.locator('.share-poster-dialog').getByRole('button', { name: 'Download PNG' }).click();
      await page.waitForFunction(() => (window.__posterShareCalls || []).length === 1);
      await page.waitForTimeout(700);
      assert.equal(downloaded, false);
      assert.equal(await page.evaluate(() => window.__posterDownloads), 0);
      assert.equal(await page.locator('.share-poster-dialog__banner').count(), 0);
    });
    await page.context().close();
  }

  {
    const page = await open(375, 812, { userAgent: IPHONE_UA, initScript: shareInitScript('fail') });
    await check('移动端非 AbortError 降级 Blob 下载', async () => {
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await ready(page, 'en');
      await page.getByRole('button', { name: 'Share poster' }).first().click();
      await waitPoster(page);
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 8000 }),
        page.locator('.share-poster-dialog').getByRole('button', { name: 'Download PNG' }).click(),
      ]);
      await page.waitForFunction(() => (window.__posterShareCalls || []).length === 1);
      const png = await readDownloadPng(download);
      assertPng900x1440(png, 'mobile fallback download');
      const dialog = page.locator('.share-poster-dialog');
      const banner = dialog.locator('.share-poster-dialog__banner');
      await banner.waitFor({ state: 'visible' });
      assert.equal(await banner.innerText(), SHARE_COPY.en.mobileDownloadHint);
      assert.equal(await dialog.locator('.share-poster-dialog__hint').count(), 0);
      assert.equal(
        await dialog.locator(`text=${SHARE_COPY.en.mobileDownloadHint}`).count(),
        1,
        'mobile fallback hint should appear once',
      );
      assert.equal(await page.locator('.share-poster-dialog__stage').getAttribute('data-poster-highlight'), 'true');
    });
    await page.context().close();
  }

  {
    const page = await open(375, 812);
    await check('375 默认弹窗实拍', async () => {
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await ready(page, 'en');
      await page.getByRole('button', { name: 'Share poster' }).first().click();
      await waitPoster(page);
      await noOverflow(page, 375);
      await shot(page, 'modal-375-default.png');
    });
    await page.context().close();
  }

  {
    const page = await open(375, 812, { userAgent: WECHAT_UA, isMobile: true, hasTouch: true });
    await check('微信 UA 点击高亮且不下载', async () => {
      await page.goto(`${BASE_URL}/?lang=zh`, { waitUntil: 'networkidle' });
      await ready(page, 'zh');
      await page.getByRole('button', { name: '分享海报' }).first().click();
      await waitPoster(page);
      let downloaded = false;
      page.once('download', () => {
        downloaded = true;
      });
      await page.locator('.share-poster-dialog').getByRole('button', { name: '下载 PNG' }).click();
      await page.waitForFunction(() => document.querySelector('.share-poster-dialog__stage')?.getAttribute('data-poster-highlight') === 'true');
      const dialog = page.locator('.share-poster-dialog');
      const banner = dialog.locator('.share-poster-dialog__banner');
      await banner.waitFor({ state: 'visible' });
      assert.equal(await banner.innerText(), SHARE_COPY.zh.wechatSave);
      assert.equal(await dialog.locator('.share-poster-dialog__hint').count(), 0);
      assert.equal(
        await dialog.locator(`text=${SHARE_COPY.zh.wechatSave}`).count(),
        1,
        'wechat hint should appear once',
      );
      assert.equal(await page.locator('.share-poster-dialog__stage').getAttribute('data-poster-highlight'), 'true');
      await page.waitForTimeout(400);
      assert.equal(downloaded, false);
      await noOverflow(page, 375);
      await shot(page, 'modal-375-wechat-highlight.png');
    });
    await page.context().close();
  }

  assert.equal(errors.length, 0, errors.join('\n'));
  console.log(`\n${passed} checks passed`);
} finally {
  await browser.close();
}
