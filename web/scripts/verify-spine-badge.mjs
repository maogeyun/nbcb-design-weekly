// 蓝脊徽章状态机单测：node web/scripts/verify-spine-badge.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  COMBO_WINDOW_MS,
  IDLE_COMBO,
  SPINE_BADGE_META,
  SPINE_BADGE_VARIANTS,
  advanceCombo,
  immediateComboAction,
  resolveCategoryBadge,
  resolveRouteAction,
  resolveRouteBadge,
  resolveSpineBadge,
  resolveTimeBadge,
  settledComboAction,
  toggleFridayOverride,
} from '../src/lib/spine-badge.ts';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
const v = (code) => SPINE_BADGE_VARIANTS[Number(code)];
const at = (y, m, d, h = 12, min = 0, s = 0) => new Date(y, m - 1, d, h, min, s);
const resolve = (input) => resolveSpineBadge({ pathname: '/', ...input });

test('16 个枚举齐全，且都有名称与文案', () => {
  assert.equal(SPINE_BADGE_VARIANTS.length, 16);
  assert.equal(new Set(SPINE_BADGE_VARIANTS).size, 16);
  SPINE_BADGE_VARIANTS.forEach((variant, index) => {
    assert.ok(variant.startsWith(`${String(index).padStart(2, '0')}-`));
    const meta = SPINE_BADGE_META[variant];
    assert.ok(meta.label && meta.copy);
    assert.doesNotMatch(meta.label + meta.copy, /[\u2196-\u2199]/);
  });
});

test('第 1 级：会话覆写高于其余各级', () => {
  for (const variant of SPINE_BADGE_VARIANTS) {
    assert.deepEqual(
      resolve({
        sessionOverride: variant,
        timeBadge: v(4),
        issueBadge: v(5),
        category: 'ui_design',
        pathname: '/archive',
      }),
      { variant, source: 'session' },
    );
  }
});

test('5 连击在解锁 15 与复原之间切换', () => {
  assert.equal(toggleFridayOverride(null), v(15));
  assert.equal(toggleFridayOverride(v(15)), null);
  assert.equal(toggleFridayOverride(v(8)), v(15));
});

test('第 2 级：时间节点高于期次、栏目与路由', () => {
  for (const timeBadge of [v(4), v(15)]) {
    assert.deepEqual(resolve({ timeBadge, issueBadge: v(5), category: 'ai_frontier' }), {
      variant: timeBadge,
      source: 'time',
    });
    assert.equal(resolve({ timeBadge, pathname: '/archive' }).variant, timeBadge);
  }
});

test('跨年窗口 12/31–1/3', () => {
  assert.equal(resolveTimeBadge(at(2026, 12, 30, 23, 59, 59)), null);
  assert.equal(resolveTimeBadge(at(2026, 12, 31, 0, 0)), v(4));
  assert.equal(resolveTimeBadge(at(2027, 1, 1)), v(4));
  assert.equal(resolveTimeBadge(at(2027, 1, 2)), v(4));
  assert.equal(resolveTimeBadge(at(2027, 1, 3, 23, 59, 59)), v(4));
  assert.equal(resolveTimeBadge(at(2027, 1, 4, 0, 0)), null);
  assert.equal(resolveTimeBadge(at(2027, 3, 31)), null);
  assert.equal(resolveTimeBadge(at(2027, 2, 1)), null);
});

test('周五 15:00–18:00', () => {
  assert.equal(at(2026, 12, 18).getDay(), 5);
  assert.equal(resolveTimeBadge(at(2026, 12, 18, 14, 59, 59)), null);
  assert.equal(resolveTimeBadge(at(2026, 12, 18, 15, 0)), v(15));
  assert.equal(resolveTimeBadge(at(2026, 12, 18, 16, 0)), v(15));
  assert.equal(resolveTimeBadge(at(2026, 12, 18, 17, 59, 59)), v(15));
  assert.equal(resolveTimeBadge(at(2026, 12, 18, 18, 0)), null);
  assert.equal(resolveTimeBadge(at(2026, 12, 17, 16, 0)), null);
  assert.equal(resolveTimeBadge(at(2026, 12, 19, 16, 0)), null);
});

test('跨年优先于周五；无时间或非法时间不命中', () => {
  const friday = at(2027, 1, 1, 16, 0);
  assert.equal(friday.getDay(), 5);
  assert.equal(resolveTimeBadge(friday), v(4));
  assert.equal(resolveTimeBadge(null), null);
  assert.equal(resolveTimeBadge(undefined), null);
  assert.equal(resolveTimeBadge(new Date('invalid')), null);
});

test('第 3 级：期次 badgeVariant 支持全部 16 个枚举，高于栏目筛选', () => {
  for (const variant of SPINE_BADGE_VARIANTS) {
    for (const pathname of ['/', '/weekly/issue-6/', '/article/art-001']) {
      assert.deepEqual(resolve({ issueBadge: variant, category: 'ui_design', pathname }), {
        variant,
        source: 'issue',
      });
    }
  }
});

test('期次覆写不覆盖功能页的路由默认', () => {
  assert.equal(resolve({ issueBadge: v(5), pathname: '/archive' }).variant, v(7));
  assert.equal(resolve({ issueBadge: v(5), pathname: '/skills' }).variant, v(12));
});

test('缺省或非法值逐级回落', () => {
  for (const bad of [undefined, null, '', '05', '16-Unknown', '05-annual-review', 5, {}, ['00-Default-Classic'], 'toString']) {
    assert.deepEqual(resolve({ sessionOverride: bad, issueBadge: bad }), {
      variant: v(0),
      source: 'default',
    });
    assert.equal(resolve({ issueBadge: bad, category: 'ui_design' }).variant, v(1));
    assert.equal(resolve({ sessionOverride: bad, pathname: '/about' }).variant, v(14));
  }
});

test('第 4 级：路由映射', () => {
  const cases = [
    ['/archive', 7],
    ['/archive/', 7],
    ['/skills', 12],
    ['/skills/', 12],
    ['/skills/jtbd', 12],
    ['/skills/jtbd/', 12],
    ['/search', 13],
    ['/search/', 13],
    ['/about', 14],
    ['/about/', 14],
  ];
  for (const [pathname, code] of cases) {
    assert.deepEqual(resolve({ pathname }), { variant: v(code), source: 'route' });
  }
  assert.equal(resolveRouteBadge('/skillsx'), null);
});

test('第 4 级：栏目筛选映射，选中时优先于路由默认', () => {
  const cases = [
    ['ui_design', 1],
    ['design_experience', 2],
    ['ai_frontier', 3],
  ];
  for (const [category, code] of cases) {
    for (const pathname of ['/', '/archive', '/weekly/issue-6']) {
      assert.deepEqual(resolve({ category, pathname }), { variant: v(code), source: 'category' });
    }
  }
  for (const other of ['all', 'year', '', null, undefined, 'constructor']) {
    assert.equal(resolveCategoryBadge(other), null);
  }
  assert.equal(resolve({ category: 'all', pathname: '/archive' }).variant, v(7));
});

test('第 5 级：00 兜底', () => {
  for (const pathname of ['/', '', '/weekly/issue-6', '/article/art-001/', '/404']) {
    assert.deepEqual(resolve({ pathname }), { variant: v(0), source: 'default' });
  }
});

test('连击窗口与 3 / 5 / 7 连击', () => {
  let state = IDLE_COMBO;
  const fired = [];
  for (let i = 0; i < 7; i += 1) {
    state = advanceCombo(state, 1000 + i * 150);
    fired.push(immediateComboAction(state.count));
  }
  assert.deepEqual(fired, ['bubble', 'none', 'stamp', 'none', 'none', 'none', 'drawer']);
  assert.equal(advanceCombo(state, state.lastAt + COMBO_WINDOW_MS).count, 8);
  assert.equal(advanceCombo(state, state.lastAt + COMBO_WINDOW_MS + 1).count, 1);

  assert.deepEqual(
    [1, 2, 3, 4, 5, 6].map(settledComboAction),
    ['route', 'none', 'none', 'none', 'toggle-friday', 'toggle-friday'],
  );
  assert.equal(resolveRouteAction('/archive/'), 'archive-filter');
  assert.equal(resolveRouteAction('/search'), 'search');
  assert.equal(resolveRouteAction('/'), null);
});

test('矢量数据与微动效覆盖全部 16 款，时长 220–360ms', () => {
  const art = fs.readFileSync(path.join(SRC, 'components/v3/spine-badge-art.ts'), 'utf8');
  const css = fs.readFileSync(path.join(SRC, 'app/pc-public-v3.css'), 'utf8');
  for (const variant of SPINE_BADGE_VARIANTS) {
    const start = art.indexOf(`'${variant}': {`);
    assert.ok(start > 0, variant);
    const block = art.slice(start, art.indexOf('\n  },', start));
    const motions = [...block.matchAll(/motion: '([^']+)'/g)].map((match) => match[1]);
    if (variant === v(0)) assert.ok(css.includes('[data-code="00"] [data-part="octopus"] { animation'));
    else assert.ok(motions.length > 0, variant);
    for (const motion of motions) {
      assert.match(css, new RegExp(`\\[data-motion="${motion}"\\][^{]*\\{ animation: sb-`), motion);
    }
  }
  const durations = [...css.matchAll(/sb-[a-z0-9-]+ (\d+)ms/g)].map((match) => Number(match[1]));
  assert.ok(durations.length >= 16);
  for (const ms of durations) assert.ok(ms >= 220 && ms <= 360, `${ms}ms`);
});
