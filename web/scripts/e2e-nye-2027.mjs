#!/usr/bin/env node
// 跨年 Logo 彩蛋端到端验证。
// BASE_URL=http://127.0.0.1:3000 node web/scripts/e2e-nye-2027.mjs
import assert from 'node:assert/strict';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');

const BASE_URL = process.env.BASE_URL ?? 'http://127.0.0.1:3000';
const BRAND = '[data-nye="brand"]';
const CARD = '[data-nye="card"]';
const COPY = '[data-nye="copy"]';
const CANVAS = '[data-nye="canvas"]';

const COPY_BY_LOCALE = {
  zh: '跨年快乐 · 2027 继续留住好判断',
  en: 'Happy 2027 · Keep your judgment sharp',
  ja: '2027年も、いい判断を誌面に。',
};

const errors = [];
let passed = 0;

const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
});

async function check(name, fn) {
  await fn();
  passed += 1;
  console.log(`  ok  ${name}`);
}

async function open({ width = 1440, height = 900, locale, reducedMotion } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    locale: locale === 'ja' ? 'ja-JP' : locale === 'en' ? 'en-US' : 'zh-CN',
    reducedMotion: reducedMotion ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(`${page.url()} ${error.message}`));
  return page;
}

async function go(page, route) {
  await page.goto(BASE_URL + route, { waitUntil: 'networkidle' });
  await page.locator(BRAND).waitFor({ state: 'visible' });
  await page.waitForFunction(() => {
    const node = document.querySelector('[data-nye="brand"]');
    return node && Object.keys(node).some((key) => key.startsWith('__reactProps'));
  });
}

async function waitCard(page) {
  await page.locator(CARD).waitFor({ state: 'visible', timeout: 2000 });
}

await check('首页单击触发彩蛋且不离开首页', async () => {
  const page = await open();
  await go(page, '/');
  await page.locator(BRAND).click();
  await waitCard(page);
  assert.equal(new URL(page.url()).pathname.replace(/\/+$/, '') || '/', '/');
  assert.equal(await page.locator(COPY).innerText(), COPY_BY_LOCALE.zh);
  await page.context().close();
});

await check('内页单击仍回首页', async () => {
  const page = await open();
  await go(page, '/about/');
  await page.locator(BRAND).click();
  await page.waitForURL((url) => (url.pathname.replace(/\/+$/, '') || '/') === '/');
  await page.waitForTimeout(200);
  assert.equal(await page.locator(CARD).count(), 0);
  await page.context().close();
});

await check('内页 1.5s 内连点 3 次触发', async () => {
  const page = await open();
  await go(page, '/archive/');
  const brand = page.locator(BRAND);
  await brand.click({ delay: 20 });
  await brand.click({ delay: 20 });
  await brand.click({ delay: 20 });
  await waitCard(page);
  await page.context().close();
});

await check('三语签语', async () => {
  for (const locale of ['zh', 'en', 'ja']) {
    const page = await open({ locale });
    await go(page, locale === 'zh' ? '/' : `/?lang=${locale}`);
    await page.locator(BRAND).click();
    await waitCard(page);
    assert.equal(await page.locator(COPY).innerText(), COPY_BY_LOCALE[locale], locale);
    await page.context().close();
  }
});

await check('prefers-reduced-motion 跳过粒子并静态展示 2027', async () => {
  const page = await open({ reducedMotion: true });
  await go(page, '/');
  await page.locator(BRAND).click();
  await waitCard(page);
  assert.equal(await page.locator(CANVAS).count(), 0);
  assert.match((await page.locator('[data-nye="year"]').innerText()).replace(/\s+/g, ''), /2027/);
  assert.equal(await page.locator(`${CARD}.is-static`).count(), 1);
  await page.context().close();
});

await check('重复触发无残留', async () => {
  const page = await open();
  await go(page, '/');
  await page.locator(BRAND).click();
  await waitCard(page);
  await page.waitForTimeout(400);
  await page.locator(BRAND).click();
  await waitCard(page);
  assert.equal(await page.locator(CARD).count(), 1);
  assert.ok((await page.locator(CANVAS).count()) <= 1);
  await page.locator(CARD).click();
  await page.locator(CARD).waitFor({ state: 'detached', timeout: 1500 });
  assert.equal(await page.locator(CANVAS).count(), 0);
  await page.context().close();
});

await check('375 纪念签不横向溢出', async () => {
  const page = await open({ width: 375, height: 812 });
  await go(page, '/');
  await page.locator(BRAND).click();
  await waitCard(page);
  const box = await page.locator(CARD).boundingBox();
  assert.ok(box, 'card box');
  assert.ok(box.x >= 15, `left ${box.x}`);
  assert.ok(box.x + box.width <= 360, `right ${box.x + box.width}`);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 1, `overflow ${overflow}`);
  await page.context().close();
});

await browser.close();

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log(`nye-2027 e2e ${passed} passed`);
