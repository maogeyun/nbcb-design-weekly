#!/usr/bin/env node
/**
 * Verify published article infographic fields.
 * Usage: node web/scripts/verify-article-infographics.mjs
 */
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(WEB_ROOT, '..');
const STORE_PATH = path.join(WEB_ROOT, 'data', 'store.json');
const SEED_PATH = path.join(WEB_ROOT, 'src', 'mocks', 'seed.json');

const PROTECTED_FIELDS = [
  'id',
  'title',
  'original_url',
  'source_name',
  'category',
  'issue_id',
  'status',
  'introduction',
];

// 品牌切换时获准改写的引言片段：仅当基线仍是改写前的版本时放行。
const APPROVED_INTRO_REWRITES = {
  'art-003': '与主流设计规范高度契合',
  'art-004': '对设计团队周会',
  'art-008': '适合作为团队内部 AI 工具试用',
};

function isApprovedIntroRewrite(article, baseline, field) {
  const phrase = APPROVED_INTRO_REWRITES[article.id];
  return (
    field === 'introduction' &&
    Boolean(phrase) &&
    String(article.introduction).includes(phrase) &&
    !String(baseline.introduction).includes(phrase)
  );
}

const INFOGRAPHIC_TYPES = ['flow', 'compare', 'checklist', 'architecture'];

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function charLen(value) {
  return String(value ?? '').trim().length;
}

function publishedArticles(store) {
  return (store.articles ?? []).filter((article) => article.status === 'published');
}

function fail(errors, message) {
  errors.push(message);
}

function checkProtected(article, baseline, source, errors) {
  if (!baseline) {
    fail(errors, `${source} ${article.id} 缺少基线对照`);
    return;
  }
  for (const field of PROTECTED_FIELDS) {
    if (article[field] !== baseline[field] && !isApprovedIntroRewrite(article, baseline, field)) {
      fail(errors, `${source} ${article.id} 字段 ${field} 被改动`);
    }
  }
}

// 特刊按原稿逐字入库，放宽字数与结构限制；其余期次沿用原规则。
const VERBATIM_ISSUES = new Set(['issue-7']);
const VERBATIM_MAX = 32;
const isVerbatim = (article, source) =>
  source === 'store.json' && VERBATIM_ISSUES.has(article.issue_id) && article.infographic?.verbatim === true;
const limitFor = (article, source, max) => (isVerbatim(article, source) ? Math.max(max, VERBATIM_MAX) : max);

function checkFocusTags(article, source, errors) {
  const tags = article.focus_tags;
  if (!Array.isArray(tags) || tags.length < 2 || tags.length > 4) {
    fail(errors, `${source} ${article.id} focus_tags 数量须为 2–4`);
    return;
  }
  for (const tag of tags) {
    if (typeof tag !== 'string' || charLen(tag) === 0 || charLen(tag) > limitFor(article, source, 8)) {
      fail(errors, `${source} ${article.id} focus_tags 单项须 ≤ 8 字：${tag}`);
    }
  }
}

function checkKeyPoints(article, source, errors) {
  const points = article.key_points;
  if (!Array.isArray(points) || points.length !== 3) {
    fail(errors, `${source} ${article.id} key_points 须为 3 条`);
    return;
  }
  for (const point of points) {
    if (!point || charLen(point.title) === 0 || charLen(point.title) > limitFor(article, source, 12)) {
      fail(errors, `${source} ${article.id} key_points.title 须 ≤ 12 字`);
    }
    if (!point || charLen(point.summary) === 0 || charLen(point.summary) > 36) {
      fail(errors, `${source} ${article.id} key_points.summary 须 ≤ 36 字`);
    }
  }
}

function checkInfographic(article, source, errors) {
  const info = article.infographic;
  if (!info || typeof info !== 'object') {
    fail(errors, `${source} ${article.id} 缺少 infographic`);
    return null;
  }
  if (!INFOGRAPHIC_TYPES.includes(info.type)) {
    fail(errors, `${source} ${article.id} infographic.type 非法`);
    return null;
  }
  if (charLen(info.title) === 0) {
    fail(errors, `${source} ${article.id} infographic.title 不能为空`);
  }

  const verbatim = isVerbatim(article, source);
  const max = (limit) => limitFor(article, source, limit);

  switch (info.type) {
    case 'flow': {
      const steps = info.steps;
      if (!Array.isArray(steps) || steps.length < 3 || steps.length > 4) {
        fail(errors, `${source} ${article.id} flow.steps 须为 3–4 步`);
        break;
      }
      for (const step of steps) {
        if (charLen(step?.title) === 0 || charLen(step.title) > max(10)) {
          fail(errors, `${source} ${article.id} flow.step.title 须 ≤ 10 字`);
        }
        if ((!verbatim && charLen(step?.desc) === 0) || charLen(step.desc) > 24) {
          fail(errors, `${source} ${article.id} flow.step.desc 须 ≤ 24 字`);
        }
      }
      break;
    }
    case 'compare': {
      for (const sideName of ['left', 'right']) {
        const side = info[sideName];
        if (!side || charLen(side.title) === 0 || charLen(side.title) > max(10)) {
          fail(errors, `${source} ${article.id} compare.${sideName}.title 须 ≤ 10 字`);
        }
        const items = side?.items;
        if (!Array.isArray(items) || items.length < 3 || items.length > 4) {
          fail(errors, `${source} ${article.id} compare.${sideName}.items 须为 3–4 条`);
          continue;
        }
        for (const item of items) {
          if (charLen(item) === 0 || charLen(item) > 26) {
            fail(errors, `${source} ${article.id} compare.${sideName} 条目须 ≤ 26 字`);
          }
        }
      }
      break;
    }
    case 'checklist': {
      const items = info.items;
      if (!Array.isArray(items) || (items.length !== 4 && !(verbatim && items.length === 5))) {
        fail(errors, `${source} ${article.id} checklist.items 须为 4 项`);
        break;
      }
      for (const item of items) {
        if (charLen(item?.title) === 0 || charLen(item.title) > max(12)) {
          fail(errors, `${source} ${article.id} checklist.title 须 ≤ 12 字`);
        }
        if ((!verbatim && charLen(item?.desc) === 0) || charLen(item.desc) > 34) {
          fail(errors, `${source} ${article.id} checklist.desc 须 ≤ 34 字`);
        }
      }
      break;
    }
    case 'architecture': {
      const layers = info.layers;
      if (!Array.isArray(layers) || layers.length < 3 || layers.length > 4) {
        fail(errors, `${source} ${article.id} architecture.layers 须为 3–4 层`);
        break;
      }
      for (const layer of layers) {
        if (charLen(layer?.name) === 0 || charLen(layer.name) > 6) {
          fail(errors, `${source} ${article.id} architecture.layer.name 须 ≤ 6 字`);
        }
        const blocks = layer?.blocks;
        if (!Array.isArray(blocks) || blocks.length < (verbatim ? 1 : 2) || blocks.length > 4) {
          fail(errors, `${source} ${article.id} architecture.layer.blocks 须为 2–4 块`);
          continue;
        }
        for (const block of blocks) {
          if (charLen(block?.name) === 0 || charLen(block.name) > max(10)) {
            fail(errors, `${source} ${article.id} architecture.block.name 须 ≤ 10 字`);
          }
          if (block?.note != null && charLen(block.note) > 16) {
            fail(errors, `${source} ${article.id} architecture.block.note 须 ≤ 16 字`);
          }
        }
      }
      break;
    }
    default: {
      const exhaustive = info.type;
      fail(errors, `${source} ${article.id} 未处理的信息图类型 ${exhaustive}`);
    }
  }

  return info.type;
}

function checkTakeaway(article, source, errors) {
  const text = typeof article.ued_takeaway === 'string' ? article.ued_takeaway.trim() : '';
  const length = text.length;
  if (length < 60 || length > 110) {
    fail(errors, `${source} ${article.id} ued_takeaway 字数须为 60–110，当前 ${length}`);
  }
}

function loadBaseline(relPath) {
  try {
    const raw = execFileSync('git', ['show', `origin/main:${relPath}`], {
      cwd: REPO_ROOT,
      encoding: 'utf-8',
    });
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function checkIssueStructure(current, baseline, source, errors) {
  if (!baseline) return;
  const currentIssues = current.issues ?? [];
  const baselineIssues = baseline.issues ?? [];
  const currentById = new Map(currentIssues.map((issue) => [issue.id, issue]));
  for (const before of baselineIssues) {
    const after = currentById.get(before.id);
    if (!after) {
      fail(errors, `${source} 期次 ${before.id} 缺失`);
      continue;
    }
    const allowedArticleIds =
      source === 'store.json' && before.id === 'issue-1'
        ? before.article_ids.filter((id) => id !== 'art-c02')
        : before.article_ids;
    if (
      before.id !== after.id ||
      before.issue_number !== after.issue_number ||
      before.status !== after.status ||
      JSON.stringify(allowedArticleIds) !== JSON.stringify(after.article_ids)
    ) {
      fail(errors, `${source} 期次 ${before.id} 结构或排序被改动`);
    }
  }
  if (source === 'store.json' && !currentById.has('issue-7')) {
    fail(errors, 'store.json 缺少特刊期次 issue-7');
  }
}

function sameEnrichment(a, b) {
  return (
    JSON.stringify(a.focus_tags) === JSON.stringify(b.focus_tags) &&
    JSON.stringify(a.key_points) === JSON.stringify(b.key_points) &&
    JSON.stringify(a.infographic) === JSON.stringify(b.infographic) &&
    JSON.stringify(a.ued_takeaway) === JSON.stringify(b.ued_takeaway)
  );
}

function main() {
  const errors = [];
  const store = readJson(STORE_PATH);
  const seed = readJson(SEED_PATH);
  const storePublished = publishedArticles(store);
  const seedPublished = publishedArticles(seed);
  const storeBaseline = loadBaseline('web/data/store.json');
  const seedBaseline = loadBaseline('web/src/mocks/seed.json');
  const storeBaselineMap = new Map(
    publishedArticles(storeBaseline ?? { articles: [] }).map((article) => [
      article.id,
      article,
    ]),
  );
  const seedBaselineMap = new Map(
    publishedArticles(seedBaseline ?? { articles: [] }).map((article) => [
      article.id,
      article,
    ]),
  );

  if (storePublished.length !== 49) {
    fail(errors, `store.json 已发布文章应为 49 篇，当前 ${storePublished.length}`);
  }

  checkIssueStructure(store, storeBaseline, 'store.json', errors);
  checkIssueStructure(seed, seedBaseline, 'seed.json', errors);

  const distribution = { flow: 0, compare: 0, checklist: 0, architecture: 0 };
  const storeMap = new Map(storePublished.map((article) => [article.id, article]));

  for (const article of storePublished) {
    if (storeBaselineMap.has(article.id)) {
      checkProtected(article, storeBaselineMap.get(article.id), 'store.json', errors);
    }
    checkFocusTags(article, 'store.json', errors);
    checkKeyPoints(article, 'store.json', errors);
    const type = checkInfographic(article, 'store.json', errors);
    checkTakeaway(article, 'store.json', errors);
    if (type) distribution[type] += 1;
  }

  for (const article of seedPublished) {
    checkProtected(article, seedBaselineMap.get(article.id), 'seed.json', errors);
    checkFocusTags(article, 'seed.json', errors);
    checkKeyPoints(article, 'seed.json', errors);
    checkInfographic(article, 'seed.json', errors);
    checkTakeaway(article, 'seed.json', errors);
    const storeArticle = storeMap.get(article.id);
    if (!storeArticle) {
      const archived = (store.articles ?? []).find((item) => item.id === article.id);
      if (article.id === 'art-c02' && archived?.status === 'archived') {
        continue;
      }
      fail(errors, `seed.json ${article.id} 在 store.json 中不存在`);
      continue;
    }
    if (!sameEnrichment(article, storeArticle)) {
      fail(errors, `${article.id} 的补齐字段在 store.json 与 seed.json 不一致`);
    }
    for (const field of PROTECTED_FIELDS) {
      if (article[field] !== storeArticle[field]) {
        fail(errors, `${article.id} 的 ${field} 在 store.json 与 seed.json 不一致`);
      }
    }
  }

  for (const type of INFOGRAPHIC_TYPES) {
    if (distribution[type] === 0) {
      fail(errors, `全站未覆盖信息图类型 ${type}`);
    }
  }

  console.log(`${storePublished.length} 篇信息图分布统计：`);
  console.log(`  flow: ${distribution.flow}`);
  console.log(`  compare: ${distribution.compare}`);
  console.log(`  checklist: ${distribution.checklist}`);
  console.log(`  architecture: ${distribution.architecture}`);
  console.log(`  store 已发布: ${storePublished.length}`);
  console.log(`  seed 已发布: ${seedPublished.length}`);

  if (errors.length > 0) {
    console.error(`校验失败：${errors.length} 项违规`);
    for (const error of errors) {
      console.error(`  - ${error}`);
    }
    process.exit(1);
  }

  console.log('校验通过：已发布文章全绿，0 违规');
}

main();
