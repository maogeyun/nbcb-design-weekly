#!/usr/bin/env node
// 三语切换端到端验证。
// BASE_URL=http://127.0.0.1:4173 [ADMIN_URL=...] [ARTIFACT_DIR=...] node web/scripts/e2e-i18n.mjs
// 可选：PLAYWRIGHT_MODULE 指定 playwright 模块路径，CHROME_PATH 指定浏览器。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { load } from './i18n-test-loader.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const { getI18n, localizeDocumentTitle } = load('lib/i18n/translate');
const { LOCALES, HTML_LANG, LOCALE_STORAGE_KEY } = load('lib/i18n/locale');
const { SPINE_BADGE_VARIANTS } = load('lib/spine-badge');

const BASE_URL = process.env.BASE_URL ?? 'http://127.0.0.1:3000';
const ADMIN_URL = process.env.ADMIN_URL;
const ARTIFACT_DIR = process.env.ARTIFACT_DIR;

const WEEKDAY = '2026-12-16T10:00:00+08:00';
const VIEWPORTS = [[1440, 900], [390, 844], [375, 812]];
const ZH_SKILL = '/skills/empathy-map/';
const EN_SKILL = '/skills/critique/';
const ROUTES = ['/', '/archive/', '/weekly/issue-7/', '/weekly/issue-6/', '/article/art-c701/', '/skills/', ZH_SKILL, EN_SKILL, '/search/', '/search/?q=design', '/about/'];
const NAV = ['最新周刊', '归档', '技能库', '关于'];
const TABS = ['周刊', '搜索', '归档', '技能', '关于'];
const FONTS = { zh: /^"?PingFang SC/, en: /^-apple-system/, ja: /^"?Hiragino Sans"?,/ };

const STAMP = '.v3-spine__stamp';
const BUBBLE = '.v3-spine-bubble';
const DRAWER = '.v3-spine-drawer';
const TRIGGER = '.v3-locale__trigger';
const option = (locale) => `[data-locale-option="${locale}"]`;

const errors = [];
let passed = 0;

const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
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

async function open({ width = 1440, height = 900, browserLocale = 'zh-CN', stored, scale = 1 } = {}) {
  const mobile = width < 1024;
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    timezoneId: 'Asia/Shanghai',
    locale: browserLocale,
    isMobile: mobile,
    hasTouch: mobile,
  });
  if (stored) {
    await context.addInitScript(([key, value]) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem(key, value);
        sessionStorage.setItem('seeded', '1');
      }
    }, [LOCALE_STORAGE_KEY, stored]);
  }
  context.setDefaultTimeout(8000);
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(WEEKDAY));
  page.on('pageerror', (error) => errors.push(`${page.url()} ${error.message}`));
  page.on('console', (message) => {
    const text = message.text();
    const url = message.location().url ?? '';
    if (/hydrat|#418|#423|#425/i.test(text)) errors.push(`${page.url()} ${text}`);
    else if (message.type() === 'error' && !/favicon|fonts\.(googleapis|gstatic)\.com/.test(`${text} ${url}`)) {
      errors.push(`${page.url()} ${text} ${url}`);
    }
  });
  return page;
}

async function ready(page, locale) {
  await page.waitForFunction(() => {
    const node = document.querySelector('[data-locale-option]');
    return node && Object.keys(node).some((key) => key.startsWith('__reactProps'));
  });
  if (locale) await expectLocale(page, locale);
  await page.locator('.v2-loading, .v2-skeleton').first().waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(150);
}

async function go(page, route, locale) {
  await page.goto(BASE_URL + route, { waitUntil: 'networkidle' });
  await ready(page, locale);
}

async function expectLocale(page, locale) {
  const site = getI18n(locale).siteName;
  await page
    .waitForFunction(([l, lang, name]) =>
      document.documentElement.lang === lang &&
      document.querySelector('.pc-public-shell')?.getAttribute('data-locale') === l &&
      document.title.endsWith(name), [locale, HTML_LANG[locale], site], { timeout: 5000 })
    .catch(async () => assert.fail(`${page.url()} 期望 ${locale}，实际 ${await page.evaluate(() => `${document.documentElement.lang} ${document.title}`)}`));
}

const isMobile = (page) => page.viewportSize().width < 1024;

async function switchTo(page, locale) {
  if (await page.locator(TRIGGER).isVisible()) await page.locator(TRIGGER).click();
  await page.locator(option(locale)).click();
  await expectLocale(page, locale);
}

const navLabels = (page) =>
  page.locator(isMobile(page) ? '.v3-tabbar__item > span:last-child' : '.pc-public-nav-link').allTextContents();

async function expectNav(page, locale) {
  const { t } = getI18n(locale);
  const labels = (await navLabels(page)).map((s) => s.trim());
  const expected = (isMobile(page) ? TABS : NAV).map((key) => t(key));
  assert.equal(labels.length, expected.length);
  expected.forEach((label, i) => assert.ok(labels[i].startsWith(label), `${labels[i]} ≠ ${label}`));
  assert.equal(await page.locator('[data-locale-option][aria-pressed="true"]').getAttribute('data-locale-option'), locale);
}

async function expectOriginal(page, locale, language) {
  const label = getI18n(locale).originalLanguage(language);
  const badge = page.locator('.v3-orig-lang');
  if (!label) {
    assert.equal(await badge.count(), 0);
    return;
  }
  assert.equal(await badge.getAttribute('data-original-language'), language);
  assert.equal(await badge.locator('.v3-orig-lang__label').textContent(), label);
  assert.equal(await badge.evaluate((n) => getComputedStyle(n).borderRadius), '0px');
}

async function combo(page, count) {
  const box = await page.locator(STAMP).boundingBox();
  for (let i = 0; i < count; i += 1) {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(80);
  }
}

async function expectDrawer(page, locale) {
  const i18n = getI18n(locale);
  await page.locator(DRAWER).waitFor();
  assert.equal(await page.locator(DRAWER).getAttribute('aria-label'), i18n.t('16 款徽章图鉴试戴'));
  assert.deepEqual(await page.locator('.v3-spine-drawer__label').allTextContents(), SPINE_BADGE_VARIANTS.map((v) => i18n.badge(v).label));
  assert.equal((await page.locator('.v3-spine-drawer__reset').textContent()).trim(), i18n.t('恢复自动规则'));
  const box = await page.locator(DRAWER).boundingBox();
  assert.ok(box.y >= 0 && box.y + box.height <= page.viewportSize().height, '抽屉超出视口');
}

/** 外壳有 overflow-x: clip，所以逐个元素检查。 */
const layoutProblems = (page) =>
  page.evaluate(() => {
    const out = [];
    const width = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > width) out.push(`document ${document.documentElement.scrollWidth}`);
    const clipped = (node) => {
      for (let a = node.parentElement; a && !a.classList.contains('pc-public-shell'); a = a.parentElement) {
        if (getComputedStyle(a).overflowX !== 'visible') return true;
      }
      return false;
    };
    for (const node of document.querySelectorAll('.pc-public-shell *')) {
      if (node.closest('svg, .v3-sr-only, .mb-banner, .mb-mast__field, .v3-spine')) continue;
      const r = node.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const id = `${node.tagName}.${node.getAttribute('class') ?? ''} "${(node.textContent ?? '').trim().slice(0, 30)}"`;
      if ((r.right > width + 1 || r.left < -1) && !clipped(node)) {
        out.push(`越界 ${id}`);
        continue;
      }
      // 索引签右侧有 18px 的斜角伪元素。
      const slack = node.classList.contains('v3-tab__idx') ? 20 : 2;
      const css = getComputedStyle(node);
      if (css.display !== 'inline' && css.overflowX === 'visible' && node.clientWidth > 0 &&
          node.tagName !== 'INPUT' && node.scrollWidth > node.clientWidth + slack) {
        out.push(`溢出 ${node.scrollWidth}/${node.clientWidth} ${id}`);
      }
    }
    return out.slice(0, 10);
  });

async function expectHeader(page) {
  const m = await page.evaluate(() => {
    const rect = (sel) => {
      const n = document.querySelector(sel);
      if (!n || !n.getClientRects().length) return null;
      const r = n.getBoundingClientRect();
      return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height, cy: r.top + r.height / 2 };
    };
    const brand = document.querySelector('.v3-brand-name');
    return {
      header: rect('.pc-public-header-wrap'),
      brand: rect('.pc-public-header__brand'),
      nav: rect('.pc-public-header__nav'),
      issue: rect('.v3-header__issue'),
      search: rect('.pc-public-header__search'),
      locale: rect('.v3-locale'),
      trigger: rect('.v3-locale__trigger'),
      brandCut: brand.scrollWidth > brand.clientWidth + 1,
      width: document.documentElement.clientWidth,
    };
  });
  const items = [m.brand, m.nav, m.issue, m.search, m.locale].filter(Boolean);
  items.forEach((item, i) => {
    assert.ok(Math.abs(item.cy - m.locale.cy) <= 4, '顶栏换行');
    if (i > 0) assert.ok(item.l >= items[i - 1].r - 1, '顶栏元素重叠');
  });
  assert.ok(m.locale.l - m.search.r <= 24, '切换器应紧邻搜索');
  assert.ok(m.locale.r <= m.width);
  assert.ok(!m.brandCut, '品牌名被截断');
  if (isMobile(page)) {
    assert.equal(Math.round(m.header.h), 56);
    assert.ok(m.trigger && m.trigger.w >= 40 && m.trigger.h >= 40, '触控区域不足');
    assert.ok(m.width - m.locale.r <= 24, '切换器应在顶栏右侧');
  }
}

async function expectTabbarClear(page) {
  if (!isMobile(page)) return;
  const m = await page.evaluate(async () => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const bar = document.querySelector('.v3-tabbar').getBoundingClientRect();
    const footer = document.querySelector('footer').getBoundingClientRect();
    const items = [...document.querySelectorAll('.v3-tabbar__item')].map((item) => {
      const box = item.getBoundingClientRect();
      const label = item.lastElementChild.getBoundingClientRect();
      return label.left >= box.left - 1 && label.right <= box.right + 1 && label.bottom <= box.bottom + 1;
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
    return { gap: bar.top - footer.bottom, items, bottom: bar.bottom, height: innerHeight };
  });
  assert.ok(m.gap >= -1, `底栏遮挡页脚 ${m.gap}`);
  assert.ok(m.items.every(Boolean), '底栏文字越界');
  assert.ok(Math.abs(m.bottom - m.height) <= 1);
}

async function main() {
  console.log('[i18n] 首屏与语言解析');
  await check('服务端 HTML 默认英文', async () => {
    const html = await (await fetch(`${BASE_URL}/`, { headers: { 'accept-language': 'zh-CN' } })).text();
    assert.match(html, /<html[^>]*lang="en"/);
    assert.match(html, /data-locale="en"/);
    assert.match(html, /<title>Moyu Weekly<\/title>/);
    assert.match(html, /Moyu Weekly/);
    assert.match(html, />Latest</);
    assert.doesNotMatch(html, />最新周刊</);
    assert.doesNotMatch(html, /正在加载本期周刊/);
    assert.match(html, /Loading this issue/);
    const article = await (await fetch(`${BASE_URL}/article/art-001/`)).text();
    const visible = article.split('self.__next_f', 1)[0];
    assert.match(article, /<html[^>]*lang="en"/);
    assert.match(article, /Config 2025: Pushing past the limits of design systems · Moyu Weekly/);
    assert.match(article, /At Config 2025, Figma showed where design systems are heading/);
    assert.doesNotMatch(visible, /Figma 在 Config 2025 上展示了设计系统的新边界/);
    assert.match(article, /data-locale="en"/);
    assert.doesNotMatch(visible, />最新周刊</);
  });
  for (const [name, route, opts, expected] of [
    ['无参数首次打开默认 en', '/', { browserLocale: 'zh-CN' }, 'en'],
    ['?lang= 优先于 localStorage', '/?lang=ja', { stored: 'en' }, 'ja'],
    ['?lang=zh 生效', '/?lang=zh', { stored: 'en' }, 'zh'],
    ['localStorage 优先于默认 en', '/', { stored: 'zh', browserLocale: 'en-US' }, 'zh'],
    ['navigator ja-JP 不再覆写默认 en', '/', { browserLocale: 'ja-JP' }, 'en'],
    ['navigator en-US 仍为 en', '/', { browserLocale: 'en-US' }, 'en'],
    ['navigator 其他语言回落 en', '/', { browserLocale: 'fr-FR' }, 'en'],
    ['非法取值逐级回落默认 en', '/?lang=xx', { stored: 'yy', browserLocale: 'ja-JP' }, 'en'],
  ]) {
    await check(name, async () => {
      const page = await open(opts);
      await go(page, route, expected);
      await expectNav(page, expected);
      await page.context().close();
    });
  }

  for (const [width, height] of VIEWPORTS) {
    for (const locale of LOCALES) {
      console.log(`[i18n] ${width}px ${locale}`);
      const page = await open({ width, height, stored: locale });
      const i18n = getI18n(locale);
      for (const route of ROUTES) {
        await check(`${route} 布局与文案`, async () => {
          await go(page, route, locale);
          await expectNav(page, locale);
          await expectHeader(page);
          assert.deepEqual(await layoutProblems(page), []);
          await expectTabbarClear(page);
          assert.match(await page.locator('.pc-public-shell').evaluate((n) => getComputedStyle(n).fontFamily), FONTS[locale]);
          assert.ok((await page.locator('footer').textContent()).includes(i18n.t('摸鱼周刊 · MOYU WEEKLY')));
          const shell = await page.locator('.pc-public-header, footer, .v3-tabbar, .v3-spine').allTextContents();
          assert.doesNotMatch(shell.join(''), /[\u2196-\u2199]/);
          if (locale === 'en') assert.doesNotMatch(shell.join('').replace(/中文|日本語|中|日/g, ''), /[\u3400-\u9fff]/);
          if (route === ZH_SKILL) await expectOriginal(page, locale, 'zh');
          if (route === EN_SKILL) await expectOriginal(page, locale, 'en');
          if (route === '/article/art-c701/' && locale === 'en') {
            const body = await page.locator('main').innerText();
            assert.doesNotMatch(body, /Figma 在 Config 2025|正在加载|最新周刊/);
          }
          if (route === '/archive/') {
            assert.equal(await page.title(), localizeDocumentTitle('Archive · Moyu Weekly', locale));
            assert.ok((await page.locator('.v2-filter-pill').allTextContents()).some((s) => s.includes(i18n.category('ui_design'))));
          }
          if (route === ZH_SKILL) {
            assert.ok((await page.locator('.pc-public-breadcrumb__nav').textContent()).includes(i18n.t('首页')));
          }
          if (route === '/about/') {
            const copy = i18n.about;
            assert.equal(await page.locator('[data-about-skills]').textContent(), '138');
            assert.equal(await page.locator('[data-about-issues]').textContent(), '07');
            assert.equal(await page.locator('[data-about-articles]').textContent(), '49');
            assert.ok((await page.locator('[data-about-inbox="hero"]').textContent()).includes('yunduan@mail.grokbot.com'));
            assert.equal(await page.locator('[data-about-inbox="hero"] a[href="mailto:yunduan@mail.grokbot.com"]').count() >= 1, true);
            const aboutText = await page.locator('.v3-about').textContent();
            assert.doesNotMatch(aboutText, /[\u2196-\u2199]/);
            if (locale === 'en') assert.doesNotMatch(aboutText, /[\u3400-\u9fff]/);
            if (locale === 'ja') {
              for (const leftover of ['编辑部手记', '发送邮件', '复制邮箱', '选稿口径', '已复制']) {
                assert.equal(aboutText.includes(leftover), false, leftover);
              }
            }
            assert.ok((await page.locator('footer').textContent()).includes('yunduan@mail.grokbot.com'));
            if (width === 375 && height === 812) {
              const box = await page.locator('[data-about-inbox="hero"]').boundingBox();
              assert.ok(box && box.y >= 0 && box.y + box.height <= 812, `375 联络条未完整露出 ${JSON.stringify(box)}`);
            }
          }
        });
      }

      await check('命令面板', async () => {
        await page.locator('.pc-public-header__search').click();
        const panel = page.locator('.v2-cmdk');
        await panel.waitFor();
        assert.equal(await panel.locator('input').getAttribute('placeholder'), i18n.t('搜索文章、期号或设计技能...'));
        await panel.getByText(i18n.hotKeywords[0], { exact: true }).first().click();
        await panel.locator('.v2-cmdk__item').first().waitFor();
        const box = await panel.locator('.v2-cmdk__panel').boundingBox();
        assert.ok(box.x >= -1 && box.x + box.width <= width + 1);
        await page.keyboard.press('Escape');
        await panel.waitFor({ state: 'detached' });
      });

      if (width >= 1024) {
        await check('徽章气泡、3/5/7 连击与抽屉', async () => {
          await go(page, '/', locale);
          const meta = i18n.badge('00-Default-Classic');
          await combo(page, 1);
          assert.ok((await page.locator(BUBBLE).textContent()).includes(meta.copy));
          await page.waitForTimeout(650);
          await combo(page, 3);
          assert.ok((await page.locator(`${BUBBLE}[data-kind="stamp"]`).textContent()).includes(i18n.t('当期印记 · STAMP')));
          await page.waitForTimeout(650);
          await combo(page, 5);
          assert.ok((await page.locator(`${BUBBLE}[data-kind="friday"]`).textContent()).includes(i18n.t('摸鱼模式已解锁。再连点 5 下就能摘下墨镜。')));
          await combo(page, 7);
          await expectDrawer(page, locale);
          await page.locator('.v3-spine-drawer__reset').click();
          assert.equal(await page.locator(STAMP).getAttribute('data-source'), 'default');
          await page.keyboard.press('Escape');
        });
      } else {
        await check('窄屏切换菜单', async () => {
          await page.locator(TRIGGER).click();
          assert.equal(await page.locator(TRIGGER).getAttribute('aria-expanded'), 'true');
          for (const item of LOCALES) {
            const box = await page.locator(option(item)).boundingBox();
            assert.ok(box.height >= 40 && box.x >= 0 && box.x + box.width <= width);
          }
          await page.keyboard.press('Escape');
          assert.equal(await page.locator(option(locale)).isVisible(), false);
        });
      }

      await check('即时切换并持久化', async () => {
        await go(page, ZH_SKILL, locale);
        await page.evaluate(() => { window.__noReload = true; });
        const order = [...LOCALES.filter((l) => l !== locale), locale];
        for (const next of order) {
          await switchTo(page, next);
          await expectNav(page, next);
          await expectOriginal(page, next, 'zh');
          assert.equal(await page.evaluate((k) => localStorage.getItem(k), LOCALE_STORAGE_KEY), next);
          assert.equal(new URL(page.url()).search, '');
        }
        const other = order[0];
        await switchTo(page, other);
        await page.locator(isMobile(page) ? '.v3-tabbar__item[href^="/archive"]' : '.pc-public-nav-link[href^="/archive"]').click();
        await page.waitForURL(/archive/);
        await page.waitForFunction((title) => document.title === title, localizeDocumentTitle('Archive · Moyu Weekly', other));
        assert.equal(await page.evaluate(() => window.__noReload), true);
        await go(page, '/', other);
      });
      await page.context().close();
    }
  }

  console.log('[i18n] 切换器细节');
  const page = await open();
  await go(page, '/archive/?lang=en', 'en');
  await check('桌面切换器样式', async () => {
    assert.deepEqual(await page.locator('.v3-locale__short').allTextContents(), ['中', 'EN', '日']);
    const style = await page.locator('.v3-locale__group').evaluate((n) => {
      const c = getComputedStyle(n);
      return [c.borderTopWidth, c.borderTopStyle, c.borderTopColor, c.borderRadius];
    });
    assert.deepEqual(style, ['1px', 'solid', 'rgb(20, 23, 31)', '0px']);
    const active = await page.locator(option('en')).evaluate((n) => [getComputedStyle(n).backgroundColor, getComputedStyle(n).color]);
    assert.deepEqual(active, ['rgb(50, 118, 249)', 'rgb(255, 255, 255)']);
  });
  await check('键盘操作并同步 ?lang=', async () => {
    await page.locator('.pc-public-header__search').focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.localeOption), 'zh');
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await expectLocale(page, 'ja');
    assert.equal(new URL(page.url()).searchParams.get('lang'), 'ja');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Space');
    await expectLocale(page, 'en');
  });
  await check('筛选与站内跳转保留 ?lang=', async () => {
    await page.locator('.v2-filter-pill', { hasText: getI18n('en').category('ai_frontier') }).click();
    await page.waitForURL(/category=ai_frontier/);
    assert.equal(new URL(page.url()).searchParams.get('lang'), 'en');
    await page.locator('.pc-public-nav-link[href^="/about"]').click();
    await page.waitForURL(/about\/?\?lang=en/);
    await page.waitForFunction((title) => document.title === title, localizeDocumentTitle('About · Moyu Weekly', 'en'));
  });
  await check('抽屉打开时切换语言', async () => {
    await combo(page, 7);
    await expectDrawer(page, 'en');
    await page.locator(option('ja')).focus();
    await page.keyboard.press('Enter');
    await expectLocale(page, 'ja');
    await expectDrawer(page, 'ja');
  });
  await page.context().close();

  if (ADMIN_URL) {
    console.log('[i18n] 后台');
    await check('/admin 保持中文且无切换器', async () => {
      const admin = await open({ stored: 'en', browserLocale: 'en-US' });
      const expectPlain = async () => {
        assert.equal(await admin.evaluate(() => document.documentElement.lang), 'en');
        assert.equal(await admin.locator('[data-locale-switcher], .pc-public-shell').count(), 0);
      };
      await admin.goto(`${ADMIN_URL}/admin/login?lang=ja`, { waitUntil: 'domcontentloaded' });
      await admin.locator('input').first().waitFor();
      await expectPlain();
      const res = await admin.request.post(`${ADMIN_URL}/api/admin/session`, {
        data: { email: process.env.ADMIN_EMAIL ?? 'editor@nbcb.com', password: process.env.ADMIN_PASSWORD ?? 'nbcb2026' },
      });
      assert.ok(res.ok());
      await admin.goto(`${ADMIN_URL}/admin/issues?lang=ja`, { waitUntil: 'domcontentloaded' });
      await admin.getByRole('heading', { name: '周刊列表' }).waitFor();
      await expectPlain();
      await admin.context().close();
    });
  }

  console.log('[i18n] 关于页复制');
  const aboutPage = await open({ stored: 'zh' });
  await go(aboutPage, '/about/', 'zh');
  await aboutPage.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await check('复制邮箱后显示已复制并恢复', async () => {
    const heroCopy = aboutPage.locator('[data-about-inbox="hero"] .v3-about-copy');
    await heroCopy.click();
    await aboutPage.waitForFunction(() => document.querySelector('[data-about-inbox="hero"] .v3-about-copy')?.textContent?.includes('已复制'));
    assert.equal(await aboutPage.locator('[data-about-inbox="hero"] [aria-live="polite"]').textContent(), '已复制');
    await aboutPage.waitForTimeout(2100);
    assert.ok((await heroCopy.textContent()).includes('复制邮箱'));
  });
  await aboutPage.context().close();

  await check('详情页标题 en → zh → ja → en 可还原', async () => {
    const titles = {
      '/': { en: 'Moyu Weekly', zh: '摸鱼周刊', ja: 'Moyu週刊' },
      '/archive/': {
        en: 'Archive · Moyu Weekly',
        zh: '往期归档 · 摸鱼周刊',
        ja: 'アーカイブ · Moyu週刊',
      },
      '/weekly/issue-6/': {
        en: 'Issue 6, 2026 · Moyu Weekly',
        zh: '2026 年第 6 期 · 摸鱼周刊',
      },
      '/weekly/issue-7/': {
        en: 'Moyu Weekly · 2027 New Year Special · Moyu Weekly',
        zh: '摸鱼周刊 · 2027 跨年特刊 · 摸鱼周刊',
      },
      '/article/art-003/': {
        en: 'Mobile Form Design: 12 Practices That Improve Completion Rates · Moyu Weekly',
        zh: '移动端表单设计：12 条提升完成率的实践 · 摸鱼周刊',
      },
      '/skills/empathy-map/': {
        en: 'Empathy Map · Moyu Weekly',
        zh: '同理心地图 · 摸鱼周刊',
      },
    };
    const page = await open({ stored: 'en' });
    for (const [route, expected] of Object.entries(titles)) {
      await go(page, route, 'en');
      if (expected.en) assert.equal(await page.title(), expected.en, route);
      const seen = { en: await page.title() };
      for (const locale of ['zh', 'ja', 'en']) {
        await switchTo(page, locale);
        seen[locale] = await page.title();
        if (expected[locale]) assert.equal(seen[locale], expected[locale], `${route} ${locale}`);
        assert.ok(seen[locale].endsWith(getI18n(locale).siteName), `${route} ${locale} ${seen[locale]}`);
      }
      assert.equal(seen.en, expected.en ?? seen.en);
    }
    await page.reload({ waitUntil: 'networkidle' });
    await ready(page, 'en');
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), LOCALE_STORAGE_KEY), 'en');
    await page.context().close();
  });

  await check('控制台无报错、无 hydration 警告', async () => assert.deepEqual(errors, []));
  if (ARTIFACT_DIR) await capture();
  console.log(`[i18n] ${passed} checks passed`);
}

async function capture() {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  const shot = async (name, route, locale, [width, height] = VIEWPORTS[0], act, clip) => {
    const page = await open({ width, height, stored: locale, scale: 2 });
    await go(page, route, locale);
    if (act) await act(page);
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, `moyu-i18n-${name}.png`), ...(clip ? { clip } : {}) });
    await page.context().close();
  };
  await shot('01-home-zh-1440', '/', 'zh');
  await shot('02-home-en-1440', '/', 'en');
  await shot('03-home-ja-1440', '/', 'ja');
  await shot('04-archive-en-1440', '/archive/', 'en');
  await shot('05-skill-badge-en-1440', ZH_SKILL, 'en');
  await shot('05-skill-badge-zh-1440', EN_SKILL, 'zh');
  await shot('06-spine-drawer-en-1440', '/', 'en', VIEWPORTS[0], async (page) => {
    await combo(page, 7);
    await page.locator('.v3-spine-drawer__item').nth(8).click();
    await page.mouse.move(1000, 500);
  });
  await shot('07-home-en-390', '/', 'en', VIEWPORTS[1]);
  await shot('07-home-ja-390', '/', 'ja', VIEWPORTS[1]);
  await shot('08-header-en-375', '/', 'en', VIEWPORTS[2], (page) => page.locator(TRIGGER).click(), { x: 0, y: 0, width: 375, height: 230 });
  await shot('08-home-en-375', '/', 'en', VIEWPORTS[2]);
}

try {
  await main();
} finally {
  await browser.close();
}
