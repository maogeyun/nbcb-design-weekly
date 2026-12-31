// 跨年 Logo 彩蛋触发规则：node web/scripts/verify-nye-2027.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './i18n-test-loader.mjs';

const N = load('lib/nye-2027');
const { MESSAGES } = load('lib/i18n/messages');
const T = load('lib/i18n/translate');

test('首页单击触发，内页单击回首页', () => {
  assert.deepEqual(N.decideLogoTrigger({ isHome: true, clickTimes: [1000], now: 1000 }), { action: 'easter-egg' });
  assert.deepEqual(N.decideLogoTrigger({ isHome: false, clickTimes: [1000], now: 1000 }), { action: 'home' });
});

test('1.5s 内第 3 击触发，超时重新计数', () => {
  assert.deepEqual(
    N.decideLogoTrigger({ isHome: false, clickTimes: [1000, 1400, 1800], now: 1800 }),
    { action: 'easter-egg' },
  );
  assert.deepEqual(
    N.decideLogoTrigger({ isHome: false, clickTimes: [1000, 1400, 2601], now: 2601 }),
    { action: 'home' },
  );
  assert.deepEqual(N.pruneClickTimes([1000, 2601], 2601), [2601]);
});

test('长按一律触发', () => {
  assert.deepEqual(
    N.decideLogoTrigger({ isHome: false, clickTimes: [], now: 1, longPress: true }),
    { action: 'easter-egg' },
  );
});

test('三语签语齐全且英文无汉字', () => {
  assert.equal(N.NYE_COPY_KEY, '跨年快乐 · 2027 继续留住好判断');
  assert.deepEqual(MESSAGES[N.NYE_COPY_KEY], [
    'Happy 2027 · Keep your judgment sharp',
    '2027年も、いい判断を誌面に。',
  ]);
  assert.equal(T.translate('zh', N.NYE_COPY_KEY), N.NYE_COPY_KEY);
  assert.equal(T.translate('en', N.NYE_COPY_KEY), 'Happy 2027 · Keep your judgment sharp');
  assert.equal(T.translate('ja', N.NYE_COPY_KEY), '2027年も、いい判断を誌面に。');
  assert.doesNotMatch(MESSAGES[N.NYE_COPY_KEY][0], /[\u3400-\u9fff]/);
});
