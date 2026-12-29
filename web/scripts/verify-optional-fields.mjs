#!/usr/bin/env node
/**
 * Boundary checks for optional V2 fields.
 * Usage:
 *   node scripts/verify-optional-fields.mjs
 *   node scripts/verify-optional-fields.mjs --base-url http://127.0.0.1:3000
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, '..');
const STORE_PATH = path.join(WEB_ROOT, 'data', 'store.json');
const SKILLS_PATH = path.join(WEB_ROOT, 'data', 'skills.json');

const READING_THEME_LIMIT = 3;
const FEATURED_ARTICLE_LIMIT = 3;
const KEY_POINT_LIMIT = 3;

function asTrimmedString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function sanitizeReadingThemes(input) {
  if (!Array.isArray(input)) return undefined;
  const themes = [];
  for (const item of input) {
    if (!item || typeof item !== 'object') continue;
    const title = asTrimmedString(item.title);
    const subtitle = asTrimmedString(item.subtitle);
    if (!title || !subtitle) continue;
    themes.push({ title, subtitle });
    if (themes.length >= READING_THEME_LIMIT) break;
  }
  return themes.length > 0 ? themes : undefined;
}

function sanitizeIdList(input, allowedIds, limit) {
  if (!Array.isArray(input)) return undefined;
  const allowed = allowedIds ? new Set(allowedIds) : null;
  const seen = new Set();
  const ids = [];
  for (const item of input) {
    const id = asTrimmedString(item);
    if (!id || seen.has(id)) continue;
    if (allowed && !allowed.has(id)) continue;
    seen.add(id);
    ids.push(id);
    if (limit !== undefined && ids.length >= limit) break;
  }
  return ids.length > 0 ? ids : undefined;
}

function sanitizeFeaturedArticleIds(input, articleIds) {
  return sanitizeIdList(input, articleIds, FEATURED_ARTICLE_LIMIT);
}

function sanitizeFocusTags(input) {
  if (!Array.isArray(input)) return undefined;
  const seen = new Set();
  const tags = [];
  for (const item of input) {
    const tag = asTrimmedString(item);
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
  }
  return tags.length > 0 ? tags : undefined;
}

function sanitizeKeyPoints(input) {
  if (!Array.isArray(input)) return undefined;
  const points = [];
  for (const item of input) {
    if (!item || typeof item !== 'object') continue;
    const title = asTrimmedString(item.title);
    const summary = asTrimmedString(item.summary);
    if (!title || !summary) continue;
    points.push({ title, summary });
    if (points.length >= KEY_POINT_LIMIT) break;
  }
  return points.length > 0 ? points : undefined;
}

function sanitizeRelatedSkillIds(input, skillIds) {
  return sanitizeIdList(input, skillIds);
}

function pruneFeaturedArticleIds(featuredIds, articleIds) {
  return sanitizeFeaturedArticleIds(featuredIds ?? [], articleIds);
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function runOfflineChecks() {
  const store = readJson(STORE_PATH);
  const skillsData = readJson(SKILLS_PATH);
  assert(Array.isArray(store.issues), 'store.issues 缺失');
  assert(Array.isArray(store.articles), 'store.articles 缺失');
  assert(Array.isArray(skillsData.skills), 'skills.json 缺失');

  for (const issue of store.issues) {
    const themes = sanitizeReadingThemes(issue.reading_themes);
    const featured = sanitizeFeaturedArticleIds(
      issue.featured_article_ids,
      issue.article_ids,
    );
    assert(
      issue.reading_themes === undefined || Array.isArray(issue.reading_themes) || themes === undefined,
      `期次 ${issue.id} reading_themes 无法兼容读取`,
    );
    assert(
      issue.featured_article_ids === undefined ||
        Array.isArray(issue.featured_article_ids) ||
        featured === undefined,
      `期次 ${issue.id} featured_article_ids 无法兼容读取`,
    );
  }

  for (const article of store.articles) {
    sanitizeFocusTags(article.focus_tags);
    sanitizeKeyPoints(article.key_points);
    sanitizeRelatedSkillIds(
      article.related_skill_ids,
      skillsData.skills.map((skill) => skill.id),
    );
  }

  const themes = sanitizeReadingThemes([
    { title: '  主线一  ', subtitle: ' 副标题一 ' },
    { title: '', subtitle: '空标题' },
    { title: '主线二', subtitle: '副标题二' },
    { title: '主线三', subtitle: '副标题三' },
    { title: '主线四', subtitle: '应被裁剪' },
  ]);
  assert(themes?.length === 3, 'reading_themes 应裁剪为最多 3 条');
  assert(themes[0].title === '主线一', 'reading_themes 应 trim');
  assert(sanitizeReadingThemes([]) === undefined, '空 reading_themes 应省略');
  assert(sanitizeReadingThemes(undefined) === undefined, '缺省 reading_themes 应兼容');

  const featured = sanitizeFeaturedArticleIds(
    ['a', 'b', 'a', 'missing', 'c', 'd'],
    ['a', 'b', 'c'],
  );
  assert(
    JSON.stringify(featured) === JSON.stringify(['a', 'b', 'c']),
    'featured_article_ids 应去重、过滤非法 ID 并最多 3 篇',
  );
  assert(
    JSON.stringify(pruneFeaturedArticleIds(['a', 'b', 'c'], ['a', 'c'])) ===
      JSON.stringify(['a', 'c']),
    '文章移出期次后应清理 featured_article_ids',
  );

  const tags = sanitizeFocusTags([' 标签A ', '', '标签A', '标签B']);
  assert(JSON.stringify(tags) === JSON.stringify(['标签A', '标签B']), 'focus_tags 应 trim 去空去重');

  const points = sanitizeKeyPoints([
    { title: ' 要点1 ', summary: ' 摘要1 ' },
    { title: '要点2', summary: '' },
    { title: '要点3', summary: '摘要3' },
    { title: '要点4', summary: '摘要4' },
    { title: '要点5', summary: '摘要5' },
  ]);
  assert(points?.length === 3, 'key_points 应裁剪空白并最多 3 条');

  const related = sanitizeRelatedSkillIds(
    ['empathy-map', 'not-exist', 'empathy-map', 'user-journey'],
    ['empathy-map', 'user-journey'],
  );
  assert(
    JSON.stringify(related) === JSON.stringify(['empathy-map', 'user-journey']),
    'related_skill_ids 应过滤非法技能并去重',
  );

  console.log('[verify-optional-fields] offline checks passed');
}

async function login(baseUrl) {
  const res = await fetch(`${baseUrl}/api/admin/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: process.env.ADMIN_EMAIL ?? 'editor@nbcb.com',
      password: process.env.ADMIN_PASSWORD ?? 'nbcb2026',
    }),
  });
  assert(res.ok, `登录失败: ${res.status}`);
  const cookie = res.headers.getSetCookie?.() ?? [];
  const header = cookie.map((item) => item.split(';')[0]).join('; ');
  assert(header.includes('nbcb_admin_session'), '未拿到后台会话 cookie');
  return header;
}

async function api(baseUrl, cookie, pathname, options = {}) {
  const res = await fetch(`${baseUrl}${pathname}`, {
    ...options,
    headers: {
      cookie,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  const json = await res.json().catch(() => ({}));
  return { res, json };
}

async function runLiveChecks(baseUrl) {
  const cookie = await login(baseUrl);
  const store = readJson(STORE_PATH);
  const skillsData = readJson(SKILLS_PATH);
  const latest = [...store.issues]
    .filter((issue) => issue.status === 'published')
    .sort((a, b) => b.issue_number - a.issue_number)[0];
  assert(latest, '没有已发布期次');
  const articleId = latest.article_ids[0];
  const skillId = skillsData.skills[0].id;
  const originalIssue = structuredClone(latest);
  const originalArticle = structuredClone(
    store.articles.find((article) => article.id === articleId),
  );
  const originalSkill = structuredClone(
    skillsData.skills.find((skill) => skill.id === skillId),
  );

  try {
    const themePatch = await api(baseUrl, cookie, `/api/admin/issues/${latest.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        reading_themes: [
          { title: ' 主题A ', subtitle: ' 说明A ' },
          { title: '', subtitle: '' },
          { title: '主题B', subtitle: '说明B' },
          { title: '主题C', subtitle: '说明C' },
          { title: '主题D', subtitle: '应裁剪' },
        ],
        featured_article_ids: [
          latest.article_ids[2],
          latest.article_ids[0],
          latest.article_ids[2],
          'not-in-issue',
          latest.article_ids[1],
          latest.article_ids[3],
        ],
      }),
    });
    assert(themePatch.res.ok, `期次 PATCH 失败: ${themePatch.json.error ?? themePatch.res.status}`);
    assert(themePatch.json.data.reading_themes.length === 3, '服务端未将 reading_themes 裁到 3 条');
    assert(themePatch.json.data.reading_themes[0].title === '主题A', '服务端未 trim reading_themes');
    assert(
      JSON.stringify(themePatch.json.data.featured_article_ids) ===
        JSON.stringify([
          latest.article_ids[2],
          latest.article_ids[0],
          latest.article_ids[1],
        ]),
      '服务端未正确清洗 featured_article_ids',
    );

    const articlePatch = await api(baseUrl, cookie, `/api/admin/articles/${articleId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        focus_tags: [' 标签1 ', '', '标签1', '标签2'],
        key_points: [
          { title: ' 要点1 ', summary: ' 摘要1 ' },
          { title: '', summary: '' },
          { title: '要点2', summary: '摘要2' },
          { title: '要点3', summary: '摘要3' },
          { title: '要点4', summary: '应裁剪' },
        ],
        related_skill_ids: [skillId, 'not-a-skill', skillId],
      }),
    });
    assert(articlePatch.res.ok, `文章 PATCH 失败: ${articlePatch.json.error ?? articlePatch.res.status}`);
    assert(
      JSON.stringify(articlePatch.json.data.focus_tags) === JSON.stringify(['标签1', '标签2']),
      '服务端未清洗 focus_tags',
    );
    assert(articlePatch.json.data.key_points.length === 3, '服务端未将 key_points 裁到 3 条');
    assert(
      JSON.stringify(articlePatch.json.data.related_skill_ids) === JSON.stringify([skillId]),
      '服务端未过滤非法 related_skill_ids',
    );

    const featuredSkill = await api(baseUrl, cookie, `/api/admin/skills/${skillId}`, {
      method: 'PATCH',
      body: JSON.stringify({ featured: true }),
    });
    assert(featuredSkill.res.ok, `技能 featured PATCH 失败: ${featuredSkill.json.error ?? featuredSkill.res.status}`);
    assert(featuredSkill.json.data.featured === true, 'Skill.featured 未落盘');

    const removedId = latest.article_ids[2];
    const removeRes = await api(baseUrl, cookie, `/api/admin/issues/${latest.id}`, {
      method: 'POST',
      body: JSON.stringify({ action: 'remove_article', articleId: removedId }),
    });
    assert(removeRes.res.ok, '移出文章失败');
    assert(
      !(removeRes.json.data.featured_article_ids ?? []).includes(removedId),
      '文章移出期次后 featured_article_ids 未自动清理',
    );

    const publicLatest = await fetch(`${baseUrl}/api/issues/latest`);
    const publicJson = await publicLatest.json();
    assert(publicLatest.ok, '公开 latest API 失败');
    assert(Array.isArray(publicJson.data.reading_themes), '公开 latest 未透传 reading_themes');
  } finally {
    await api(baseUrl, cookie, `/api/admin/issues/${latest.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        title: originalIssue.title,
        publish_date: originalIssue.publish_date,
        cover_summary: originalIssue.cover_summary,
        reading_themes: originalIssue.reading_themes ?? [],
        featured_article_ids: originalIssue.featured_article_ids ?? [],
      }),
    });
    await api(baseUrl, cookie, `/api/admin/articles/${articleId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        title: originalArticle.title,
        original_url: originalArticle.original_url,
        source_name: originalArticle.source_name,
        published_at: originalArticle.published_at,
        language: originalArticle.language,
        category: originalArticle.category,
        introduction: originalArticle.introduction,
        intro_reviewed: originalArticle.intro_reviewed,
        focus_tags: originalArticle.focus_tags ?? [],
        key_points: originalArticle.key_points ?? [],
        related_skill_ids: originalArticle.related_skill_ids ?? [],
      }),
    });
    await api(baseUrl, cookie, `/api/admin/skills/${skillId}`, {
      method: 'PATCH',
      body: JSON.stringify({ featured: Boolean(originalSkill.featured) }),
    });
  }

  console.log('[verify-optional-fields] live API checks passed');
}

const baseUrlFlag = process.argv.indexOf('--base-url');
const baseUrl = baseUrlFlag >= 0 ? process.argv[baseUrlFlag + 1] : '';

runOfflineChecks();
if (baseUrl) {
  await runLiveChecks(baseUrl);
}
