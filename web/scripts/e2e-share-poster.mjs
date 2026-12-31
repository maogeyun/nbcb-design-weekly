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

async function open(width, height) {
  const mobile = width < 1024;
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    timezoneId: 'Asia/Shanghai',
    locale: 'en-US',
    isMobile: mobile,
    hasTouch: mobile,
    permissions: ['clipboard-read', 'clipboard-write'],
    acceptDownloads: true,
  });
  context.setDefaultTimeout(15000);
  const page = await context.newPage();
  attach(page);
  return page;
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
      const downloadLink = dialog.locator('a.share-poster-dialog__download');
      assert.equal(await downloadLink.count(), 1);
      const href = await downloadLink.getAttribute('href');
      assert.ok(href?.startsWith('data:image/png'));
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 8000 }).catch(() => null),
        downloadLink.click(),
      ]);
      if (download) {
        const suggested = download.suggestedFilename();
        assert.match(suggested, /^moyu-weekly-.+-(en|zh|ja)\.png$/);
      }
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

  assert.equal(errors.length, 0, errors.join('\n'));
  console.log(`\n${passed} checks passed`);
} finally {
  await browser.close();
}
