#!/usr/bin/env node
/**
 * Wave 2 译文覆盖率与中文残留门禁。
 * Usage: node web/scripts/verify-i18n-content.mjs [--dir web/i18n-content]
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { WEB_ROOT, load } from './i18n-test-loader.mjs';

const ROOT = path.resolve(WEB_ROOT, '..');
const args = process.argv.slice(2);
const dirFlag = args.indexOf('--dir');
const CONTENT_DIR =
  dirFlag >= 0
    ? path.resolve(process.cwd(), args[dirFlag + 1])
    : path.join(WEB_ROOT, 'i18n-content');

const O = load('lib/i18n/overlay');

const store = JSON.parse(fs.readFileSync(path.join(WEB_ROOT, 'data/store.json'), 'utf8'));
const skills = JSON.parse(fs.readFileSync(path.join(WEB_ROOT, 'data/skills.json'), 'utf8')).skills;
const publishedIssues = store.issues.filter((i) => i.status === 'published');
const publishedArticles = store.articles.filter((a) => a.status === 'published');

const HAN = /[\u3400-\u9fff]/;
const KANA = /[\u3040-\u30ff\u31f0-\u31ff\uff66-\uff9f]/;
const CJK = /[\u3400-\u9fff\u3040-\u30ff\u31f0-\u31ff\uff66-\uff9f]/;
/** 简体中文特有标点；日文常用的、。：「」等不在此列 */
const ZH_PUNCT = /[，”“‘’【】《》]/;

const WHITELIST = new Set();
for (const locale of ['en', 'ja']) {
  const file = path.join(CONTENT_DIR, locale, '_whitelist.txt');
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, 'utf8').split(/\n/)) {
    const phrase = line.replace(/#.*$/, '').trim();
    if (phrase) WHITELIST.add(phrase);
  }
}

function readOverlay(locale, collection) {
  const file = path.join(CONTENT_DIR, locale, `${collection}.json`);
  assert.ok(fs.existsSync(file), `缺少译文文件 ${file}`);
  const json = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.ok(json && typeof json.data === 'object' && !Array.isArray(json.data), `${file} 需要 { data: {} }`);
  return json.data;
}

function scrub(text) {
  let value = text;
  for (const phrase of WHITELIST) value = value.split(phrase).join('');
  return value;
}

function walkStrings(value, pathKey, visit) {
  if (typeof value === 'string') {
    visit(pathKey, value);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => walkStrings(item, `${pathKey}[${index}]`, visit));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (
        key === 'id' ||
        key === 'code' ||
        key === 'number' ||
        key === 'type' ||
        key === 'status' ||
        key === 'category' ||
        key === 'language' ||
        key === 'verbatim' ||
        key === 'href' ||
        key === 'url' ||
        key === 'motif' ||
        key === 'logo' ||
        key === 'highlight_path' ||
        key === 'swatches' ||
        /(?:_id|_ids|_url|_path|_at|_date|_status)$/.test(key)
      ) {
        continue;
      }
      walkStrings(child, pathKey ? `${pathKey}.${key}` : key, visit);
    }
  }
}

/** 源对象里所有需要展示翻译的字符串路径 */
function requiredPaths(source) {
  const paths = [];
  walkStrings(source, '', (p, text) => {
    if (text.trim() && HAN.test(text)) paths.push(p);
  });
  return paths;
}

function getPath(obj, pathKey) {
  const parts = pathKey.match(/[^.[\]]+/g) ?? [];
  let cur = obj;
  for (const part of parts) {
    if (cur == null) return undefined;
    cur = cur[part];
  }
  return cur;
}

function assertTranslated(locale, id, pathKey, sourceText, translated) {
  const label = `${locale}/${id}.${pathKey}`;
  assert.equal(typeof translated, 'string', `${label} 缺失`);
  assert.ok(translated.trim(), `${label} 为空`);
  if (locale === 'en') {
    const cleaned = scrub(translated);
    assert.doesNotMatch(cleaned, CJK, `${label} 含 CJK：${translated.slice(0, 80)}`);
    return;
  }
  const cleaned = scrub(translated);
  assert.doesNotMatch(cleaned, ZH_PUNCT, `${label} 含简体中文标点：${translated.slice(0, 80)}`);
  // 日语与中文共用汉字的短标签（如「判断力」「道路」）允许与源文相同；
  // 含假名/标点的长句若完全等于中文源，则视为未译。
  if (HAN.test(sourceText) && translated === sourceText) {
    const sharedKanjiOk = !KANA.test(sourceText) && sourceText.length <= 8 && !ZH_PUNCT.test(sourceText);
    assert.ok(sharedKanjiOk, `${label} 仍是中文原文`);
  }
  if (HAN.test(cleaned) && !KANA.test(cleaned) && cleaned.length >= 16) {
    assert.fail(`${label} 长句无假名，疑似未译：${translated.slice(0, 80)}`);
  }
}

function articleSource(article) {
  const out = {
    title: article.title,
    introduction: article.introduction,
    focus_tags: article.focus_tags,
    key_points: article.key_points,
    ued_takeaway: article.ued_takeaway,
  };
  if (article.infographic) {
    const { type: _t, verbatim: _v, ...rest } = article.infographic;
    out.infographic = rest;
  }
  return out;
}

function issueSource(issue) {
  const out = {
    title: issue.title,
    cover_summary: issue.cover_summary,
  };
  if (issue.special_badge) out.special_badge = issue.special_badge;
  if (issue.special_sections) out.special_sections = issue.special_sections.map(({ title }) => ({ title }));
  if (issue.editorial_retrospective) out.editorial_retrospective = issue.editorial_retrospective;
  if (issue.editorial_notes) out.editorial_notes = issue.editorial_notes;
  if (issue.banner_config) {
    const b = issue.banner_config;
    out.banner_config = {};
    for (const key of ['stamp_text', 'header_label', 'secondary_label', 'title', 'subtitle', 'card', 'alt']) {
      if (b[key] != null) out.banner_config[key] = b[key];
    }
  }
  return out;
}

const COVER_COPY = {
  'issue-1': { headline: { lead: '设计系统往前走，', turn: 'AI 改写工作流。' } },
  'issue-2': { headline: { lead: 'AI 重塑设计，', turn: '设计也重塑 AI。' } },
  'issue-3': { headline: { lead: '把感觉说清楚，', turn: '让 AI 成为搭子。' } },
  'issue-4': { headline: { lead: '少画一张界面，', turn: '多定一条规则。' } },
  'issue-5': { headline: { lead: '从系统债务，', turn: '讲到轻轻一推。' } },
  'issue-6': {
    headline: { lead: '省下的时间，', turn: '把判断往后推。' },
    themes: {
      'art-c489': '智能 UI：让界面随问题生成',
      'art-c490': '设计审核：把重复核对交给工作流',
      'art-c491': '摩擦设计：在确认之前停一停',
    },
  },
  'issue-7': { headline: { lead: '好做的界面越来越多，', turn: '难外包的是判断。' } },
};

function loadLocale(locale) {
  return {
    issues: readOverlay(locale, 'issues'),
    articles: readOverlay(locale, 'articles'),
    skills: readOverlay(locale, 'skills'),
  };
}

test('manifest 规模：7 期 / 49 篇 / 138 技能', () => {
  assert.equal(publishedIssues.length, 7);
  assert.equal(publishedArticles.length, 49);
  assert.equal(skills.length, 138);
});

for (const locale of ['en', 'ja']) {
  test(`${locale} 译文文件齐全且 id 全集覆盖`, () => {
    const data = loadLocale(locale);
    assert.deepEqual(Object.keys(data.issues).sort(), publishedIssues.map((i) => i.id).sort());
    assert.deepEqual(Object.keys(data.articles).sort(), publishedArticles.map((a) => a.id).sort());
    assert.deepEqual(Object.keys(data.skills).sort(), skills.map((s) => s.id).sort());
  });

  test(`${locale} 文章必填展示字段 100% 覆盖且无中文残留`, () => {
    const data = loadLocale(locale);
    const missing = [];
    for (const article of publishedArticles) {
      const source = articleSource(article);
      const overlay = data.articles[article.id];
      assert.ok(overlay, article.id);
      // 标题即使源为英文，也必须出现在 overlay 里（覆盖率）
      assert.equal(typeof overlay.title, 'string', `${locale}/${article.id}.title`);
      assert.ok(overlay.title.trim(), `${locale}/${article.id}.title empty`);
      if (locale === 'en') assert.doesNotMatch(scrub(overlay.title), CJK, `${article.id}.title`);
      else assertTranslated(locale, article.id, 'title', article.title, overlay.title);

      for (const pathKey of requiredPaths(source)) {
        if (pathKey === 'title') continue;
        const srcText = getPath(source, pathKey);
        const translated = getPath(overlay, pathKey);
        try {
          assertTranslated(locale, article.id, pathKey, srcText, translated);
        } catch (error) {
          missing.push(String(error.message));
        }
      }
      // 合并后前台可见字段也不应残留（双保险）
      const merged = O.localizeArticle(article, { ...O.EMPTY_OVERLAY, articles: { [article.id]: overlay } });
      walkStrings(articleSource(merged), '', (p, text) => {
        if (!text.trim()) return;
        if (locale === 'en') {
          if (CJK.test(scrub(text))) missing.push(`${article.id} merged ${p}: ${text.slice(0, 60)}`);
        }
      });
    }
    assert.deepEqual(missing.slice(0, 20), [], missing.slice(0, 20).join('\n'));
  });

  test(`${locale} 期次与封面短句 100% 覆盖且无中文残留`, () => {
    const data = loadLocale(locale);
    const missing = [];
    for (const issue of publishedIssues) {
      const overlay = data.issues[issue.id];
      assert.ok(overlay, issue.id);
      const source = issueSource(issue);
      for (const pathKey of requiredPaths(source)) {
        try {
          assertTranslated(locale, issue.id, pathKey, getPath(source, pathKey), getPath(overlay, pathKey));
        } catch (error) {
          missing.push(String(error.message));
        }
      }
      const cover = COVER_COPY[issue.id];
      assert.ok(overlay.cover_copy?.headline?.lead && overlay.cover_copy?.headline?.turn, `${issue.id} cover_copy`);
      assertTranslated(locale, issue.id, 'cover_copy.headline.lead', cover.headline.lead, overlay.cover_copy.headline.lead);
      assertTranslated(locale, issue.id, 'cover_copy.headline.turn', cover.headline.turn, overlay.cover_copy.headline.turn);
      if (cover.themes) {
        for (const [id, text] of Object.entries(cover.themes)) {
          assertTranslated(locale, issue.id, `cover_copy.themes.${id}`, text, overlay.cover_copy.themes?.[id]);
        }
      }
    }
    assert.deepEqual(missing.slice(0, 20), [], missing.slice(0, 20).join('\n'));
  });

  test(`${locale} 技能元数据 100% 覆盖且无中文残留`, () => {
    const data = loadLocale(locale);
    for (const skill of skills) {
      const overlay = data.skills[skill.id];
      assert.ok(overlay, skill.id);
      assertTranslated(locale, skill.id, 'name', skill.name, overlay.name);
      assertTranslated(locale, skill.id, 'introduction', skill.introduction, overlay.introduction);
      assert.equal(Object.keys(overlay).sort().join(','), 'introduction,name');
    }
  });
}

test('覆盖层不改写结构字段（抽检）', () => {
  const en = loadLocale('en');
  const article = publishedArticles.find((a) => a.infographic);
  const merged = O.localizeArticle(article, { ...O.EMPTY_OVERLAY, articles: { [article.id]: en.articles[article.id] } });
  assert.equal(merged.infographic.type, article.infographic.type);
  assert.equal(merged.infographic.verbatim, article.infographic.verbatim);
  assert.equal(merged.category, article.category);
  assert.equal(merged.id, article.id);
});

console.log(
  `[i18n-content] checked ${publishedIssues.length} issues / ${publishedArticles.length} articles / ${skills.length} skills × en,ja from ${CONTENT_DIR}`,
);
