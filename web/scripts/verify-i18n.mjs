// 三语切换单测：node web/scripts/verify-i18n.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { SRC, WEB_ROOT, load } from './i18n-test-loader.mjs';

const L = load('lib/i18n/locale');
const T = load('lib/i18n/translate');
const O = load('lib/i18n/overlay');
const { DEFAULT_EN_OVERLAY } = load('lib/i18n/default-en-overlay');
const X = load('lib/i18n/text');
const E = load('lib/i18n/enums');
const B = load('lib/i18n/banner');
const { listAvailableOverlays } = load('lib/i18n/overlay-manifest');
const { MESSAGES } = load('lib/i18n/messages');
const { BADGE_I18N } = load('lib/i18n/badges');
const { ABOUT_I18N } = load('lib/i18n/about');
const { SPINE_BADGE_VARIANTS, SPINE_BADGE_META } = load('lib/spine-badge');
const { CATEGORY_LABELS, SKILL_CATEGORY_LABELS } = load('lib/constants');
const S = load('lib/search-match');
const { splitHighlight } = load('lib/search-highlight');
const D = load('lib/skill-display');
const { splitStepHeading, buildSkillOutline } = load('lib/skill-outline');
const V = load('lib/v2-content');
const V3 = load('lib/v3-editorial');
const C = load('lib/breadcrumb-routes');

const store = JSON.parse(fs.readFileSync(path.join(WEB_ROOT, 'data/store.json'), 'utf8'));
const zh = T.getI18n('zh');
const en = T.getI18n('en');
const ja = T.getI18n('ja');
const HAN = /[\u3400-\u9fff]/;
const ARROWS = /[\u2196-\u2199]/;

/* ---------- 语言解析 ---------- */

test('优先级：?lang= > localStorage > en', () => {
  assert.equal(L.DEFAULT_LOCALE, 'en');
  assert.deepEqual(L.resolveLocale({ query: 'ja', stored: 'en', navigatorLanguage: 'zh-CN' }), { locale: 'ja', source: 'query' });
  assert.deepEqual(L.resolveLocale({ query: 'zh', stored: 'en', navigatorLanguage: 'ja' }), { locale: 'zh', source: 'query' });
  assert.deepEqual(L.resolveLocale({ stored: 'zh', navigatorLanguage: 'en-US' }), { locale: 'zh', source: 'storage' });
  assert.deepEqual(L.resolveLocale({ stored: 'ja', navigatorLanguage: 'zh-CN' }), { locale: 'ja', source: 'storage' });
  assert.deepEqual(L.resolveLocale({ navigatorLanguage: 'ja-JP' }), { locale: 'en', source: 'default' });
  assert.deepEqual(L.resolveLocale({ navigatorLanguage: 'zh-CN' }), { locale: 'en', source: 'default' });
  assert.deepEqual(L.resolveLocale({}), { locale: 'en', source: 'default' });
});

test('navigator.language 不再参与首次解析', () => {
  for (const lang of ['zh-CN', 'zh-TW', 'ja-JP', 'en-US', 'fr-FR', 'ko', '', null, undefined]) {
    assert.deepEqual(L.resolveLocale({ navigatorLanguage: lang }), { locale: 'en', source: 'default' });
  }
});

test('非法取值视为未提供', () => {
  for (const bad of ['fr', 'EN', 'en-US', '', ' ja', '__proto__', 42, null, undefined, {}]) {
    assert.equal(L.parseLocale(bad), null, String(bad));
  }
  assert.equal(L.resolveLocale({ query: 'fr', stored: 'ja' }).locale, 'ja');
  assert.equal(L.resolveLocale({ query: 'xx', stored: 'klingon', navigatorLanguage: 'zh-CN' }).locale, 'en');
  assert.equal(L.resolveLocale({ query: 'xx', stored: 'yy', navigatorLanguage: 'ja' }).locale, 'en');
  assert.equal(T.getI18n('xx').locale, 'zh');
});

test('html lang 与 ?lang= 同步', () => {
  assert.deepEqual(L.HTML_LANG, { zh: 'zh-CN', en: 'en', ja: 'ja' });
  assert.equal(L.readLocaleQuery('?q=a&lang=ja'), 'ja');
  assert.equal(L.readLocaleQuery(''), null);
  assert.equal(L.syncLocaleQuery('?q=a&lang=ja', 'en'), '?q=a&lang=en');
  assert.equal(L.syncLocaleQuery('?q=a', 'en'), '?q=a');
  assert.equal(L.syncLocaleQuery('', 'en'), '');
  assert.equal(L.preserveLocaleQuery(new URLSearchParams('category=x'), '?lang=ja').toString(), 'category=x&lang=ja');
  assert.equal(L.preserveLocaleQuery(new URLSearchParams('category=x'), '').toString(), 'category=x');
  assert.equal(L.withLocaleQuery('', 'en'), '?lang=en');
});

/* ---------- 译文覆盖层 ---------- */

const article = {
  id: 'a1',
  issue_id: 'i1',
  title: '原标题',
  introduction: '原导读',
  category: 'ui_design',
  original_url: 'https://example.com',
  published_at: '2026-12-31',
  click_count: 3,
  focus_tags: ['甲', '乙'],
  key_points: [{ title: '要点', summary: '说明' }],
};
const overlay = (patch) => ({ ...O.EMPTY_OVERLAY, ...patch });

test('覆盖层按字段合并，缺失、空串、类型不符回退中文', () => {
  const merged = O.localizeArticle(article, overlay({
    articles: { a1: { title: 'Title', introduction: '  ', focus_tags: [null, 'B'], key_points: [{ title: 'Point', summary: 7 }] } },
  }));
  assert.equal(merged.title, 'Title');
  assert.equal(merged.introduction, '原导读');
  assert.deepEqual(merged.focus_tags, ['甲', 'B']);
  assert.deepEqual(merged.key_points, [{ title: 'Point', summary: '说明' }]);
  assert.equal(article.title, '原标题');
});

test('覆盖层不能改写结构字段或新增字段', () => {
  const merged = O.mergeOverlay(article, {
    id: 'x', issue_id: 'x', category: 'x', original_url: 'x', published_at: 'x', click_count: 9, extra: 'x',
  });
  assert.equal(merged, article);
  assert.equal(O.localizeArticle(article, overlay({ articles: { other: { title: 'x' } } })), article);
  const list = [article];
  assert.equal(O.localizeArticles(list, O.EMPTY_OVERLAY), list);
});

test('技能只覆盖名称与简介；期次带出封面与 Banner 附加译文', () => {
  const skill = { id: 's1', name: '名', introduction: '介', content: '正文', category: 'user_analysis' };
  assert.deepEqual(
    O.localizeSkill(skill, overlay({ skills: { s1: { name: 'Name', content: 'Body' } } })),
    { ...skill, name: 'Name' },
  );
  const issue = { id: 'issue-6', title: '2026 年第 6 期', summary: '摘要', articles: [article] };
  const merged = O.localizeIssue(issue, overlay({
    issues: { 'issue-6': { summary: 'Summary', cover_copy: { headline: { lead: 'Lead,' } }, banner_config: { stamp_text: 'Stamp' } } },
    articles: { a1: { title: 'Title' } },
  }));
  assert.equal(merged.summary, 'Summary');
  assert.equal(merged.title, issue.title);
  assert.equal(merged.articles[0].title, 'Title');
  assert.deepEqual(merged.banner_overlay, { stamp_text: 'Stamp' });
  assert.deepEqual(V3.resolveCoverHeadline(merged, [], 'en'), { lead: 'Lead,', turn: '把判断往后推。' });
});

test('加载器懒加载并缓存', async () => {
  const calls = [];
  const loader = O.createOverlayLoader(async (url) => {
    calls.push(url);
    return { ok: true, json: async () => ({ data: { a1: { title: 'T' } } }) };
  });
  assert.equal(calls.length, 0);
  assert.equal(await loader.loadAll('zh'), O.EMPTY_OVERLAY);
  assert.equal(calls.length, 0);
  await Promise.all([loader.load('en', 'articles'), loader.load('en', 'articles')]);
  await loader.load('en', 'articles');
  assert.deepEqual(calls, ['/static-data/i18n/en/articles.json']);
  const all = await loader.loadAll('ja');
  assert.deepEqual(all.skills, { a1: { title: 'T' } });
  assert.equal(calls.length, 4);
});

test('404、网络错误、坏 JSON 静默回落', async () => {
  for (const fetcher of [
    async () => ({ ok: false, status: 404, json: async () => ({}) }),
    async () => { throw new Error('offline'); },
    async () => ({ ok: true, json: async () => { throw new SyntaxError('bad'); } }),
    async () => ({ ok: true, json: async () => ({ data: [] }) }),
  ]) {
    const loader = O.createOverlayLoader(fetcher);
    assert.deepEqual(await loader.load('en', 'issues'), {});
    assert.equal(await loader.loadAll('ja'), O.EMPTY_OVERLAY);
  }
});

test('默认英文覆盖层在构建期注入', () => {
  assert.ok(Object.keys(DEFAULT_EN_OVERLAY.issues).length >= 7);
  assert.ok(Object.keys(DEFAULT_EN_OVERLAY.articles).length >= 49);
  assert.ok(Object.keys(DEFAULT_EN_OVERLAY.skills).length >= 138);
  assert.equal(DEFAULT_EN_OVERLAY.articles['art-001'].title, 'Config 2025: Pushing past the limits of design systems');
  assert.doesNotMatch(String(DEFAULT_EN_OVERLAY.articles['art-001'].introduction), /[\u3400-\u9fff]/);
});

test('只请求构建期声明存在的覆盖文件', async () => {
  const calls = [];
  const loader = O.createOverlayLoader(async (url) => { calls.push(url); return { ok: false }; }, []);
  assert.equal(await loader.loadAll('en'), O.EMPTY_OVERLAY);
  assert.equal(calls.length, 0);
  loader.setAvailable(['en/skills']);
  await loader.loadAll('en');
  assert.deepEqual(calls, ['/static-data/i18n/en/skills.json']);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moyu-i18n-'));
  try {
    assert.deepEqual(listAvailableOverlays(path.join(dir, 'none')), []);
    fs.mkdirSync(path.join(dir, 'ja'));
    fs.writeFileSync(path.join(dir, 'ja', 'issues.json'), '{}');
    assert.deepEqual(listAvailableOverlays(dir), ['ja/issues']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* ---------- 格式化 ---------- */

test('日期格式', () => {
  assert.equal(zh.date('2026-12-31'), '2026-12-31');
  assert.equal(en.date('2026-12-31'), 'Dec 31, 2026');
  assert.equal(ja.date('2026-01-05'), '2026年1月5日');
  assert.equal(en.date('2026-01-05T23:59:00Z'), 'Jan 5, 2026');
  for (const bad of ['', 'soon', '2026-13-01']) assert.equal(en.date(bad), bad);
});

test('阅读时长与期次', () => {
  assert.deepEqual([zh, en, ja].map((i) => i.minutes(5)), ['约 5 分钟', '~5 min', '約5分']);
  assert.deepEqual([zh, en, ja].map((i) => i.readTime(3)), ['预计阅读 3 分钟', '3 min read', '読了目安 3分']);
  assert.deepEqual([zh, en, ja].map((i) => i.issue(6)), ['第 6 期', 'Issue 6', '第6号']);
  assert.equal(en.issueText('2026 年第 6 期'), 'Issue 6, 2026');
  assert.equal(ja.issueText('2026 年第 6 期'), '2026年 第6号');
  assert.equal(en.issueText('自定义刊名'), '自定义刊名');
  assert.equal(en.t('{n} 篇', { n: 1 }), '1 article');
  assert.equal(en.t('{n} 篇', { n: 2 }), '2 articles');
  assert.equal(D.skillDownloadLabel('a.ZIP', 'en'), 'Download Skill (.zip)');
  assert.equal(V.formatReadingTimeLabel('字'.repeat(800)), '约 2 分钟');
  assert.equal(V.formatReadingTimeLabel('word '.repeat(660), 'en'), '~3 min');
  assert.equal(X.readingMinutes('あ'.repeat(1200)), 3);
  assert.equal(X.readingMinutes(''), 1);
});

test('分类、阶段、角色与信息图枚举', () => {
  assert.deepEqual(E.CATEGORY_I18N.zh, CATEGORY_LABELS);
  assert.deepEqual(E.STAGE_I18N.zh, SKILL_CATEGORY_LABELS);
  for (const [table, source] of [[E.CATEGORY_I18N, CATEGORY_LABELS], [E.STAGE_I18N, SKILL_CATEGORY_LABELS], [E.INFOGRAPHIC_I18N, V3.INFOGRAPHIC_LABELS]]) {
    assert.deepEqual(table.zh, source);
    for (const locale of ['en', 'ja']) {
      assert.deepEqual(Object.keys(table[locale]).sort(), Object.keys(source).sort());
      for (const value of Object.values(table[locale])) assert.ok(value.trim());
    }
    for (const value of Object.values(table.en)) assert.doesNotMatch(value, HAN);
  }
  assert.equal(en.category('ai_frontier'), 'AI Frontier');
  assert.equal(ja.stage('user_analysis'), 'ユーザー分析');
  assert.equal(D.skillApplicabilityLabel({ category: 'user_analysis' }), '用户分析 · 设计 / 产品');
  assert.equal(D.skillApplicabilityLabel({ category: 'user_analysis' }, 'en'), 'User Research · Design / Product');
  assert.equal(ja.role, 'デザイン / プロダクト');
});

test('原文语种徽标', () => {
  assert.equal(zh.originalLanguage('zh'), null);
  assert.equal(zh.originalLanguage('en'), '英文原文');
  assert.equal(en.originalLanguage('zh'), 'Original Chinese');
  assert.equal(en.originalLanguage('en'), 'English Original');
  assert.equal(ja.originalLanguage('zh'), '中国語原文');
  assert.equal(ja.originalLanguage('en'), '英語原文');
  assert.equal(X.detectContentLanguage('## 适用场景'), 'zh');
  assert.equal(X.detectContentLanguage('## When to use'), 'en');
});

test('页面标题与面包屑', () => {
  assert.equal(T.localizeDocumentTitle('Moyu Weekly', 'en'), 'Moyu Weekly');
  assert.equal(T.localizeDocumentTitle('Moyu Weekly', 'zh'), '摸鱼周刊');
  assert.equal(T.localizeDocumentTitle('Moyu Weekly', 'ja'), 'Moyu週刊');
  assert.equal(T.localizeDocumentTitle('Archive · Moyu Weekly', 'en'), 'Archive · Moyu Weekly');
  assert.equal(T.localizeDocumentTitle('Archive · Moyu Weekly', 'zh'), '往期归档 · 摸鱼周刊');
  assert.equal(T.localizeDocumentTitle('Archive · Moyu Weekly', 'ja'), 'アーカイブ · Moyu週刊');
  assert.equal(T.localizeDocumentTitle('摸鱼周刊', 'en'), 'Moyu Weekly');
  assert.equal(T.localizeDocumentTitle('往期归档 · 摸鱼周刊', 'ja'), 'アーカイブ · Moyu週刊');
  assert.equal(T.localizeDocumentTitle('往期归档 · 摸鱼周刊', 'zh'), '往期归档 · 摸鱼周刊');
  assert.equal(T.localizeDocumentTitle('Title · Moyu Weekly', 'zh', '原标题'), '原标题 · 摸鱼周刊');
  assert.equal(T.localizeDocumentTitle('原标题 · 摸鱼周刊', 'en', 'Title'), 'Title · Moyu Weekly');
  assert.equal(T.localizeDocumentTitle('Issue 6, 2026 · Moyu Weekly', 'zh'), '2026 年第 6 期 · 摸鱼周刊');
  assert.equal(T.localizeDocumentTitle('别的标题', 'en'), '别的标题');
  const crumbs = (locale) => C.resolveBreadcrumbs({
    pathname: '/skills/x', searchParams: new URLSearchParams(), pageData: { skillName: 'X', skillCategory: 'user_analysis' }, locale,
  }).map((c) => c.label);
  assert.deepEqual(crumbs(undefined), ['首页', '设计技能库', '用户分析', 'X']);
  assert.deepEqual(crumbs('en'), ['Home', 'Design Skills', 'User Research', 'X']);
  assert.deepEqual(crumbs('ja'), ['ホーム', 'デザインスキル集', 'ユーザー分析', 'X']);
});

test('Banner 壳与特刊目录', () => {
  assert.equal(B.localizeChapterTitle('壹 · 回看 2026', 'en'), 'I · 2026 Review');
  assert.equal(B.localizeChapterTitle('壹 · 回看 2026', 'zh'), '壹 · 回看 2026');
  assert.equal(B.localizeBannerText('自定义文字', 'en'), '自定义文字');
  for (const issue of store.issues.filter((i) => i.status === 'published')) {
    const banner = B.resolveLocalizedBanner(issue, 'en');
    const shell = [banner.stamp, banner.alt, banner.card?.kicker, banner.card?.count].filter(Boolean).join(' ');
    assert.doesNotMatch(shell, HAN, issue.id);
    if (banner.template === 'special-2027') {
      for (const [index, item] of banner.card.items.entries()) {
        assert.doesNotMatch(Object.values(B.localizeIndexItem(item, index, 'en')).join(' '), HAN, item);
      }
      for (const chapter of B.resolveLocalizedChapters(issue, 'en')) assert.doesNotMatch(chapter.label, HAN);
    }
    const patched = B.resolveLocalizedBanner({ ...issue, banner_overlay: { stamp_text: 'Custom' } }, 'en');
    assert.equal(patched.stamp, 'Custom');
  }
});

/* ---------- 词典 ---------- */

test('词典三语齐全，占位符一致', () => {
  const names = (s) => [...new Set([...s.matchAll(/\{(\w+)/g)].map((m) => m[1]))].sort();
  for (const [key, pair] of Object.entries(MESSAGES)) {
    assert.equal(pair.length, 2, key);
    for (const value of pair) {
      assert.ok(value.trim(), key);
      assert.deepEqual(names(value), names(key), `${key} → ${value}`);
    }
    assert.doesNotMatch(pair[0], HAN, key);
  }
  assert.equal(T.translate('en', '不存在的键'), '不存在的键');
});

test('16 款徽章的标签与气泡三语齐全', () => {
  assert.equal(BADGE_I18N.zh, SPINE_BADGE_META);
  for (const locale of L.LOCALES) {
    assert.deepEqual(Object.keys(BADGE_I18N[locale]).sort(), [...SPINE_BADGE_VARIANTS].sort());
    for (const { label, copy } of Object.values(BADGE_I18N[locale])) {
      assert.ok(label && copy);
      if (locale === 'en') assert.doesNotMatch(label + copy, HAN);
    }
  }
  for (const key of ['当期印记 · STAMP', '摸鱼模式已解锁。再连点 5 下就能摘下墨镜。', '墨镜已摘下，徽章恢复自动规则。', '16 款徽章图鉴试戴', '恢复自动规则']) {
    assert.ok(T.isMessageKey(key), key);
  }
});

test('译文与源码不含 U+2196–2199', () => {
  const tables = [MESSAGES, BADGE_I18N, ABOUT_I18N, E.CATEGORY_I18N, E.STAGE_I18N, E.INFOGRAPHIC_I18N, E.FALLBACK_HEADLINE_I18N];
  assert.doesNotMatch(JSON.stringify(tables), ARROWS);
  for (const file of fs.readdirSync(path.join(SRC, 'lib/i18n'))) {
    assert.doesNotMatch(fs.readFileSync(path.join(SRC, 'lib/i18n', file), 'utf8'), ARROWS, file);
  }
});

test('关于页英日译文齐全且英文无汉字', () => {
  const keys = Object.keys(ABOUT_I18N.zh);
  for (const locale of ['en', 'ja']) {
    assert.deepEqual(Object.keys(ABOUT_I18N[locale]).sort(), keys.slice().sort());
  }
  const flatten = (copy) => JSON.stringify({
    ...copy,
    leadSkills: copy.leadSkills(138),
    publishItems: copy.publishItems(138),
  });
  assert.doesNotMatch(flatten(ABOUT_I18N.en), HAN);
  assert.match(ABOUT_I18N.zh.copied, /已复制/);
  assert.equal(ABOUT_I18N.en.copied, 'Copied');
  assert.equal(ABOUT_I18N.ja.copied, 'コピー済み');
});

test('三语字栈，且 i18n.css 只作用于公开站', () => {
  const css = fs.readFileSync(path.join(SRC, 'app/i18n.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(css.includes('"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif'));
  assert.ok(css.includes('"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif'));
  assert.match(css, /\[data-locale="en"\]\s*\{[^}]*--font-v3-mono/);
  for (const [, selector] of css.matchAll(/([^{}]+)\{/g)) {
    const value = selector.trim();
    if (!value.startsWith('@media')) assert.ok(value.startsWith('.pc-public-shell'), value);
  }
});

/* ---------- 文本解析解耦 ---------- */

test('检索：英日匹配、跨语种别名与高亮', () => {
  assert.equal(S.localizedTextMatches('Design systems', 'system'), false);
  assert.equal(S.localizedTextMatches('Design systems', 'system', 'en'), true);
  assert.equal(S.localizedTextMatches('Building', 'ui', 'en'), false);
  assert.equal(S.localizedTextMatches('维护设计系统', 'Design system', 'en'), true);
  assert.equal(S.localizedTextMatches('维护设计系统', 'デザインシステム', 'ja'), true);
  assert.equal(S.localizedTextMatches('Figma の使い方', 'ＦＩＧＭＡ、使い方', 'ja'), true);
  const fields = { title: 'Motion', summary: 'tokens', rest: 'nngroup' };
  assert.deepEqual(['motion', 'tokens', 'motion nngroup', 'zzz'].map((q) => S.matchRank(fields, q, 'en')), [3, 2, 1, 0]);
  assert.equal(S.matchRank(S.articleSearchFields(article, 'en'), 'UI Design', 'en'), 2);
  const hits = (parts) => parts.filter((p) => p.hit).map((p) => p.text);
  assert.deepEqual(hits(splitHighlight('维护设计系统', 'design system', 'en')), ['设计系统']);
  assert.deepEqual(hits(splitHighlight('Design systems', 'system', 'en')), ['systems']);
  assert.equal(en.hotKeywords.length, zh.hotKeywords.length);
  ja.hotKeywords.forEach((k, i) => assert.notEqual(k, zh.hotKeywords[i]));
});

test('摘要偏好跟随界面语言', () => {
  const item = { ...article, introduction: '中文导读', key_points: [{ title: 't', summary: 'English summary' }, { title: 't', summary: '日本語の要約' }] };
  assert.equal(S.preferredArticleSummary(item), '中文导读');
  assert.equal(S.preferredArticleSummary(item, 'en'), 'English summary');
  assert.equal(S.preferredArticleSummary(item, 'ja'), '日本語の要約');
  assert.equal(S.preferredArticleSummary(article, 'en'), '原导读');
});

test('摘要拆句与分段', () => {
  assert.deepEqual(X.splitSentences('第一句。第二句！'), ['第一句。', '第二句！']);
  assert.deepEqual(X.splitSentences('Use tools, e.g. Figma. Version 2.5 is out! Next?'), ['Use tools, e.g. Figma.', 'Version 2.5 is out!', 'Next?']);
  assert.deepEqual(X.splitSentences('「本当？」と聞いた。次です!'), ['「本当？」', 'と聞いた。', '次です!']);
  assert.deepEqual(V.splitCoverSummaryParagraphs('开篇。先看界面。最后，收尾。'), ['开篇。', '先看界面。', '最后，收尾。']);
  assert.deepEqual(
    V.splitCoverSummaryParagraphs('Intro here. First, the interface. It is calm. Finally, people.'),
    ['Intro here.', 'First, the interface. It is calm.', 'Finally, people.'],
  );
  assert.deepEqual(V.splitCoverSummaryParagraphs('はじめに。まずは画面を見る。最後に人を見る。'), ['はじめに。', 'まずは画面を見る。', '最後に人を見る。']);
  const long = 'Designers keep asking better questions about the tools they use. '.repeat(12).trim();
  const cut = V.truncateHomeSummary(long);
  assert.ok(cut.length >= 250 && cut.length <= 350, String(cut.length));
  assert.ok(long.startsWith(cut) && cut.endsWith('.'));
  assert.ok(V.splitCoverSummaryParagraphs(long).length >= 2);
  assert.equal(V.splitCoverSummaryParagraphs(long).join(' '), long);
});

test('封面标题拆分', () => {
  const lead = (title, introduction) => [{ ...article, status: 'published', title, introduction }];
  assert.deepEqual(V3.resolveCoverHeadline({ id: 'n' }, lead('Fewer screens, clearer rules', 'An English body.'), 'en'), { lead: 'Fewer screens,', turn: 'clearer rules' });
  assert.deepEqual(V3.resolveCoverHeadline({ id: 'n' }, lead('画面を減らして、ルールを増やす', '日本語の本文'), 'ja'), { lead: '画面を減らして、', turn: 'ルールを増やす' });
  assert.deepEqual(V3.resolveCoverHeadline({ id: 'n' }, [], 'en'), E.FALLBACK_HEADLINE_I18N.en);
  assert.equal(V3.coverPhrase({ lead: 'Fewer screens,', turn: 'clearer rules' }), 'Fewer screens, clearer rules');
});

test('技能模板、步骤与锚点', () => {
  for (const title of ['交付模板', '输出模板', 'Output Template', 'Deliverable template', '出力テンプレート', '納品用テンプレート']) {
    assert.ok(D.isTemplateHeading(title), title);
    assert.equal(D.splitSkillContent(`## ${title}\n\nbody`)[0].type, 'template', title);
  }
  assert.ok(!D.isTemplateHeading('Overview'));
  assert.deepEqual(splitStepHeading('步骤 2：访谈'), { step: '2', title: '访谈' });
  assert.deepEqual(splitStepHeading('Step 2: Interview'), { step: '2', title: 'Interview' });
  assert.deepEqual(splitStepHeading('Phase 3: Review'), { step: '3', title: 'Review' });
  assert.deepEqual(splitStepHeading('ステップ1：準備'), { step: '1', title: '準備' });
  assert.deepEqual(splitStepHeading('第2段階：確認'), { step: '2', title: '確認' });
  const outline = buildSkillOutline('## II. Setup (optional)\n\na\n\n## 第2章 準備\n\nb');
  assert.deepEqual(outline.sections.map((s) => s.short), ['Setup', '準備']);
  assert.equal(V.extractMarkdownHeadings('## はじめに')[0].id, 'section-はじめに');
});

test('相关技能按英日关键词匹配', () => {
  const skills = [
    { id: 's1', name: 'Alpha', introduction: 'Pricing tables', category: 'user_analysis' },
    { id: 's2', name: 'Beta', introduction: 'Interview synthesis', category: 'user_analysis' },
    { id: 's3', name: 'Gamma', introduction: 'インタビューの進め方', category: 'user_analysis' },
  ];
  const base = { title: 'T', category: 'design_experience' };
  assert.equal(V.resolveRelatedSkills({ ...base, introduction: 'How interviews and synthesis work' }, skills)[0].id, 's2');
  assert.equal(V.resolveRelatedSkills({ ...base, introduction: 'よいインタビューとは' }, skills)[0].id, 's3');
});
