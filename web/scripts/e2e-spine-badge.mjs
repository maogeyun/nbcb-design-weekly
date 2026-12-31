#!/usr/bin/env node
// 蓝脊徽章端到端验证。
// BASE_URL=http://127.0.0.1:4173 [BASELINE_URL=...] [ADMIN_URL=...] [ARTIFACT_DIR=...] node web/scripts/e2e-spine-badge.mjs
// 可选：PLAYWRIGHT_MODULE 指定 playwright 模块路径，CHROME_PATH 指定浏览器。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');

const BASE_URL = process.env.BASE_URL ?? 'http://127.0.0.1:3000';
const BASELINE_URL = process.env.BASELINE_URL;
const ADMIN_URL = process.env.ADMIN_URL;
const ARTIFACT_DIR = process.env.ARTIFACT_DIR;

const WEEKDAY = '2026-12-16T10:00:00+08:00';
const NEW_YEAR = '2026-12-31T10:00:00+08:00';
const FRIDAY = '2026-12-18T16:00:00+08:00';
const NEW_YEAR_FRIDAY = '2027-01-01T16:00:00+08:00';
const SETTLE = 650;

const STAMP = '.v3-spine__stamp';
const BUBBLE = '.v3-spine-bubble';
const DRAWER = '.v3-spine-drawer';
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

async function open({ time = WEEKDAY, width = 1440, height = 900, ...rest } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: ARTIFACT_DIR ? 2 : 1,
    timezoneId: 'Asia/Shanghai',
    locale: 'zh-CN',
    ...rest,
  });
  await context.addInitScript(() => {
    localStorage.setItem('moyu-locale', 'zh');
  });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(time));
  page.on('pageerror', (error) => errors.push(`${page.url()} ${error.message}`));
  page.on('console', (message) => {
    const text = message.text();
    if (/hydrat|#418|#423|#425/i.test(text)) errors.push(`${page.url()} ${text}`);
    else if (message.type() === 'error' && !/favicon|Failed to load resource/.test(text)) {
      errors.push(`${page.url()} ${text}`);
    }
  });
  return page;
}

async function go(page, route, base = BASE_URL) {
  await page.goto(base + route, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => {
    const node = document.querySelector('.v3-spine__stamp');
    return node && Object.keys(node).some((key) => key.startsWith('__reactProps'));
  });
  await page.locator('.v2-loading, .v2-skeleton').first().waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(150);
}

const code = (page) => page.locator(`${STAMP} svg`).getAttribute('data-code');

async function expectCode(page, expected) {
  await page
    .locator(`${STAMP} svg[data-code="${expected}"]`)
    .waitFor({ state: 'attached', timeout: 4000 })
    .catch(async () => assert.fail(`${page.url()} 期望 ${expected}，实际 ${await code(page)}`));
}

async function combo(page, count) {
  const box = await page.locator(STAMP).boundingBox();
  for (let i = 0; i < count; i += 1) {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(80);
  }
}

async function shot(page, name) {
  if (!ARTIFACT_DIR) return;
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(ARTIFACT_DIR, `moyu-spine-badge-${name}.png`) });
}

async function expectPaperCard(locator) {
  const style = await locator.evaluate((node) => {
    const css = getComputedStyle(node);
    return [css.backgroundColor, css.borderTopWidth, css.borderTopColor, css.borderRadius, css.fontSize, css.boxShadow, css.fontFamily];
  });
  assert.deepEqual(style.slice(0, 6), ['rgb(250, 249, 246)', '1px', 'rgb(20, 23, 31)', '0px', '12px', 'none']);
  assert.match(style[6], /PingFang SC/);
}

/** 记录下一次触发的动画，并采样各关键帧的位移。 */
async function captureMotion(page, selector, trigger) {
  await page.waitForTimeout(420);
  await page.evaluate((sel) => {
    const svg = document.querySelector(sel);
    window.__motion = new Promise((resolve) => {
      const observer = new MutationObserver(() => {
        if (!svg.hasAttribute('data-playing')) return;
        observer.disconnect();
        const scale = svg.getBoundingClientRect().width / 96;
        const result = svg.getAnimations({ subtree: true }).map((animation) => {
          const timing = animation.effect.getTiming();
          const frames = animation.effect.getKeyframes();
          const props = new Set();
          let shift = 0;
          for (const frame of frames) {
            for (const key of Object.keys(frame)) {
              if (!['offset', 'computedOffset', 'easing', 'composite'].includes(key)) props.add(key);
            }
            for (const match of (frame.transform ?? '').matchAll(/translate[XY]?\(([^)]*)\)/g)) {
              for (const value of match[1].split(',')) shift = Math.max(shift, Math.abs(parseFloat(value)) * scale);
            }
          }
          return { name: animation.animationName, duration: timing.duration, iterations: timing.iterations, props: [...props], shift };
        });
        resolve(result);
      });
      observer.observe(svg, { attributes: true });
    });
  }, selector);
  await trigger();
  return page.evaluate(() => window.__motion);
}

async function main() {
  console.log('[spine-badge] 静态 HTML 与时间规则');
  await check('静态 HTML 不含时间规则结果', async () => {
    const html = await (await fetch(`${BASE_URL}/`)).text();
    assert.match(html, /data-badge="00-Default-Classic"/);
    const archive = await (await fetch(`${BASE_URL}/archive/`)).text();
    assert.match(archive, /data-badge="07-Archive-Folder"/);
  });
  for (const [time, expected, label] of [
    [WEEKDAY, '00', '工作日'],
    [NEW_YEAR, '04', '12/31'],
    [FRIDAY, '15', '周五 16:00'],
    [NEW_YEAR_FRIDAY, '04', '1/1 周五 16:00'],
  ]) {
    await check(`${label} 首页为 ${expected}`, async () => {
      const page = await open({ time });
      await go(page, '/');
      await expectCode(page, expected);
      await page.context().close();
    });
  }

  const page = await open();
  console.log('[spine-badge] 路由与栏目');
  for (const [route, expected, name] of [
    ['/archive/', '07', '02-archive-07-1440'],
    ['/skills/', '12', '03-skills-12-1440'],
    ['/search/', '13', '04-search-13-1440'],
    ['/about/', '14'],
    ['/weekly/issue-6/', '00'],
    ['/article/art-001/', '00'],
  ]) {
    await check(`${route} 为 ${expected}`, async () => {
      await go(page, route);
      await expectCode(page, expected);
      if (name) await shot(page, name);
    });
  }
  await check('技能详情为 12', async () => {
    await go(page, '/skills/');
    const href = await page.locator('main a[href^="/skills/"]').first().getAttribute('href');
    await go(page, href);
    await expectCode(page, '12');
  });

  const filters = [['UI设计', '01'], ['设计经验', '02'], ['AI前沿', '03']];
  for (const [route, fallback] of [['/', '00'], ['/archive/', '07'], ['/weekly/issue-7/', '00']]) {
    await check(`${route} 栏目筛选同步蓝脊`, async () => {
      await go(page, route);
      for (const [label, expected] of filters) {
        await page.locator('.v2-filter-pill', { hasText: label }).click();
        await expectCode(page, expected);
      }
      await page.locator('.v2-filter-pill', { hasText: '全部' }).click();
      await expectCode(page, fallback);
    });
  }
  await check('带筛选参数直达，站内跳转后清除筛选', async () => {
    await go(page, '/archive/?category=ai_frontier');
    await expectCode(page, '03');
    await page.locator('.pc-public-header__brand').click();
    await expectCode(page, '00');
  });

  console.log('[spine-badge] 悬停、聚焦与单击');
  await go(page, '/');
  await check('默认静止，尺寸 36×36', async () => {
    const svg = page.locator(`${STAMP} svg`);
    const box = await svg.boundingBox();
    assert.deepEqual([box.width, box.height], [36, 36]);
    assert.equal(await svg.evaluate((node) => node.getAnimations({ subtree: true }).length), 0);
    assert.equal(await svg.evaluate((node) => getComputedStyle(node).color), 'rgb(255, 255, 255)');
  });
  await check('键盘聚焦触发微动效', async () => {
    const motion = await captureMotion(page, `${STAMP} svg`, () => page.keyboard.press('Tab'));
    assert.equal(motion[0]?.name, 'sb-sway');
    await page.locator(STAMP).blur();
  });
  await check('单击弹出气泡，约 2.8s 后消失', async () => {
    await combo(page, 1);
    const bubble = page.locator(BUBBLE);
    await bubble.waitFor();
    const started = Date.now();
    await expectPaperCard(bubble);
    assert.ok((await bubble.boundingBox()).x >= 56);
    await page.waitForTimeout(400);
    await shot(page, '01-home-00-bubble-1440');
    await bubble.waitFor({ state: 'detached', timeout: 4000 });
    const elapsed = Date.now() - started;
    assert.ok(elapsed > 2300 && elapsed < 3600, `气泡停留 ${elapsed}ms`);
  });
  await check('点击气泡立即关闭', async () => {
    await combo(page, 1);
    await page.locator(BUBBLE).click();
    await page.locator(BUBBLE).waitFor({ state: 'detached', timeout: 500 });
    await page.waitForTimeout(SETTLE);
  });

  console.log('[spine-badge] 连击彩蛋');
  await check('3 连击轻颤并展示印记', async () => {
    await combo(page, 3);
    await page.locator(`${BUBBLE}[data-kind="stamp"]`).waitFor();
    assert.match(await page.locator(BUBBLE).innerText(), /当期印记/);
    assert.equal(await page.locator(`${STAMP}.is-shaking`).count(), 1);
    await page.waitForTimeout(SETTLE);
    await expectCode(page, '00');
  });
  await check('5 连击解锁 15，跨页保留', async () => {
    await combo(page, 5);
    await expectCode(page, '15');
    await page.waitForTimeout(400);
    await shot(page, '05-combo-15-1440');
    await page.locator('.pc-public-nav-link', { hasText: '归档' }).click();
    await page.waitForURL(/archive/);
    await expectCode(page, '15');
    await page.locator('.pc-public-header__brand').click();
    await page.waitForURL((url) => url.pathname === '/');
    await page.waitForTimeout(300);
  });
  await check('再次 5 连击复原', async () => {
    await combo(page, 5);
    await expectCode(page, '00');
  });
  await check('7 连击打开抽屉，不改动覆写', async () => {
    await combo(page, 7);
    await page.locator(DRAWER).waitFor();
    await page.waitForTimeout(SETTLE);
    await expectCode(page, '00');
    assert.equal(await page.locator(BUBBLE).count(), 0);
    await expectPaperCard(page.locator(DRAWER));
  });
  await check('16 款结构完整，clipPath 唯一', async () => {
    const badges = await page.locator('.v3-spine-badge').evaluateAll((nodes) =>
      nodes.map((svg) => {
        const clip = svg.querySelector('clipPath');
        const ref = svg.querySelector('[clip-path]').getAttribute('clip-path');
        const box = svg.querySelector('[data-part="octopus"] path').getBBox();
        return {
          code: svg.dataset.code,
          viewBox: svg.getAttribute('viewBox'),
          parts: [...svg.querySelectorAll(':scope > [data-part]')].map((g) => g.dataset.part).join(),
          id: clip.id,
          linked: ref === `url(#${clip.id})`,
          drawn: box.width > 0 && box.height > 0,
        };
      }),
    );
    assert.equal(badges.length, 17);
    assert.equal(new Set(badges.map((b) => b.id)).size, 17);
    assert.equal(new Set(badges.map((b) => b.code)).size, 16);
    for (const b of badges) {
      assert.equal(b.viewBox, '0 0 96 96');
      assert.equal(b.parts, 'ring,octopus,accent');
      assert.ok(b.linked && b.drawn, b.code);
    }
    const swatch = await page.locator('.v3-spine-drawer__swatch').first().evaluate((n) => [getComputedStyle(n).backgroundColor, getComputedStyle(n).color]);
    assert.deepEqual(swatch, ['rgb(50, 118, 249)', 'rgb(255, 255, 255)']);
    const cutouts = await page.locator(`${DRAWER} path[style*="spine-badge-cutout"]`).evaluateAll((nodes) => nodes.map((n) => getComputedStyle(n).fill));
    assert.equal(cutouts.length, 6);
    assert.ok(cutouts.every((fill) => fill === 'rgb(50, 118, 249)'));
  });
  await check('16 款均可试戴，各有专属一次性微动效', async () => {
    const seen = new Set();
    for (let i = 0; i < 16; i += 1) {
      const expected = String(i).padStart(2, '0');
      await page.locator('.v3-spine-drawer__item').nth(i).click();
      await expectCode(page, expected);
      const motion = await captureMotion(page, `${STAMP} svg`, () => page.locator(STAMP).hover());
      assert.ok(motion.length > 0, `${expected} 无动效`);
      for (const m of motion) {
        assert.ok(m.duration >= 220 && m.duration <= 360, `${m.name} ${m.duration}`);
        assert.equal(m.iterations, 1);
        assert.ok(m.shift <= 2.01, `${m.name} 位移 ${m.shift}`);
        for (const prop of m.props) assert.ok(['transform', 'opacity', 'strokeDashoffset'].includes(prop), prop);
        assert.ok(!seen.has(m.name), `${m.name} 重复`);
      }
      motion.forEach((m) => seen.add(m.name));
      await page.waitForTimeout(450);
      assert.equal(await page.locator(`${STAMP} svg`).evaluate((n) => n.getAnimations({ subtree: true }).length), 0);
    }
  });
  await page.locator('.v3-spine-drawer__item').nth(8).click();
  await page.mouse.move(900, 500);
  await page.waitForTimeout(500);
  await shot(page, '06-drawer-1440');
  await check('一键恢复自动规则，Esc 关闭抽屉', async () => {
    await page.getByRole('button', { name: '恢复自动规则' }).click();
    await expectCode(page, '00');
    assert.equal(await page.locator(STAMP).getAttribute('data-source'), 'default');
    await page.keyboard.press('Escape');
    await page.locator(DRAWER).waitFor({ state: 'detached' });
    assert.ok(await page.locator(STAMP).evaluate((n) => n === document.activeElement));
  });
  await check('刷新后恢复自动规则', async () => {
    await page.waitForTimeout(SETTLE);
    await combo(page, 5);
    await expectCode(page, '15');
    await go(page, '/');
    await expectCode(page, '00');
  });

  console.log('[spine-badge] 路由单击动作');
  await check('归档页单击滑到筛选区，连击不滚动', async () => {
    await page.setViewportSize({ width: 1440, height: 600 });
    await go(page, '/archive/');
    await page.evaluate(() => window.scrollTo(0, 700));
    const before = await page.evaluate(() => window.scrollY);
    assert.ok(before > 300);
    await combo(page, 3);
    await page.waitForTimeout(SETTLE + 300);
    assert.equal(await page.evaluate(() => window.scrollY), before);
    await combo(page, 1);
    await page.waitForFunction(() => {
      const top = document.querySelector('[data-spine-anchor]').getBoundingClientRect().top;
      return top >= 0 && top < 60;
    }, null, { timeout: 4000 });
    await page.setViewportSize({ width: 1440, height: 900 });
  });
  await check('搜索页单击唤起快捷搜索，连击不唤起', async () => {
    await go(page, '/search/');
    await combo(page, 3);
    await page.waitForTimeout(SETTLE);
    assert.equal(await page.locator('.v2-cmdk').count(), 0);
    await combo(page, 1);
    await page.locator('.v2-cmdk').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.v2-cmdk').waitFor({ state: 'detached' });
    await page.keyboard.press('Control+k');
    await page.locator('.v2-cmdk').waitFor();
    await page.keyboard.press('Escape');
  });
  await page.context().close();

  console.log('[spine-badge] 减少动态效果');
  await check('prefers-reduced-motion 下无动画，状态照常', async () => {
    const calm = await open({ reducedMotion: 'reduce' });
    await go(calm, '/');
    const running = () => calm.evaluate(() => document.querySelector('.v3-spine').getAnimations({ subtree: true }).length);
    await calm.locator(STAMP).hover();
    assert.equal(await running(), 0);
    await combo(calm, 1);
    await calm.locator(BUBBLE).waitFor();
    assert.equal(await running(), 0);
    await calm.waitForTimeout(SETTLE);
    await combo(calm, 3);
    await calm.locator(`${BUBBLE}[data-kind="stamp"]`).waitFor();
    assert.equal(await running(), 0);
    await calm.waitForTimeout(SETTLE);
    await combo(calm, 7);
    await calm.locator(DRAWER).waitFor();
    await calm.locator('.v3-spine-drawer__item').nth(8).click();
    await expectCode(calm, '08');
    assert.equal(await running(), 0);
    // 即使被强制标记为播放，CSS 也会关闭动画。
    await calm.locator(`${STAMP} svg`).evaluate((n) => n.setAttribute('data-playing', 'true'));
    assert.equal(await running(), 0);
    await calm.context().close();
  });

  console.log('[spine-badge] 移动端');
  const layout = (p) =>
    p.evaluate(() => {
      const rect = (sel) => {
        const node = document.querySelector(sel);
        if (!node) return null;
        const r = node.getBoundingClientRect();
        return [r.x, r.y, r.width, r.height].map(Math.round).join(',');
      };
      return {
        scrollWidth: document.documentElement.scrollWidth,
        scrollHeight: document.documentElement.scrollHeight,
        header: rect('.pc-public-header'),
        main: rect('.v3-main'),
        footer: rect('footer'),
        fixed: [...document.querySelectorAll('body *')]
          .filter((n) => getComputedStyle(n).position === 'fixed' && n.getClientRects().length > 0)
          .map((n) => n.getAttribute('class')),
      };
    });
  for (const width of [390, 375, 768]) {
    const mobile = await open({ width, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const baseline = BASELINE_URL ? await open({ width, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }) : null;
    for (const [route, name] of [['/', 'home'], ['/archive/', 'archive'], ['/skills/'], ['/search/']]) {
      await check(`${width}px ${route} 无溢出、无额外占位`, async () => {
        await go(mobile, route);
        assert.equal(await mobile.locator(STAMP).isVisible(), false);
        assert.equal(await mobile.locator(`${BUBBLE}, ${DRAWER}`).count(), 0);
        const now = await layout(mobile);
        assert.ok(now.scrollWidth <= width, `scrollWidth ${now.scrollWidth}`);
        if (baseline) {
          await go(baseline, route, BASELINE_URL);
          assert.deepEqual(now, await layout(baseline));
        }
        if (width === 390 && name) await shot(mobile, `07-${name}-390`);
      });
    }
    await mobile.context().close();
    await baseline?.context().close();
  }

  if (ADMIN_URL) {
    console.log('[spine-badge] 后台');
    await check('/admin 不渲染蓝脊徽章', async () => {
      const admin = await open();
      await admin.goto(`${ADMIN_URL}/admin/login`, { waitUntil: 'domcontentloaded' });
      await admin.locator('input').first().waitFor();
      assert.equal(await admin.locator('.v3-spine, .v3-spine-badge').count(), 0);
      const res = await admin.request.post(`${ADMIN_URL}/api/admin/session`, {
        data: {
          email: process.env.ADMIN_EMAIL ?? 'editor@nbcb.com',
          password: process.env.ADMIN_PASSWORD ?? 'nbcb2026',
        },
      });
      assert.ok(res.ok());
      await admin.goto(`${ADMIN_URL}/admin/issues`, { waitUntil: 'domcontentloaded' });
      await admin.getByRole('heading', { name: '周刊列表' }).waitFor();
      assert.equal(await admin.locator('.v3-spine, .v3-spine-badge').count(), 0);
      await admin.context().close();
    });
  }

  await check('控制台无报错、无 hydration 警告', async () => {
    assert.deepEqual(errors, []);
  });
  console.log(`[spine-badge] ${passed} checks passed`);
}

try {
  await main();
} finally {
  await browser.close();
}
