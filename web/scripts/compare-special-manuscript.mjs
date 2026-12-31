#!/usr/bin/env node
/**
 * 逐字比对特刊原稿与入库数据。
 * Usage: node web/scripts/compare-special-manuscript.mjs <manuscript.md> [--issue issue-7] [--site static-site]
 *
 * 比对 web/data/store.json 与 static-site/static-data 两份数据，
 * 并检查已导出页面是否包含导语、文章字段、回看全文与技能链接。
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(WEB_ROOT, '..');

const args = process.argv.slice(2);
function option(name, fallback) {
  const index = args.indexOf(name);
  if (index === -1) return fallback;
  const [value] = args.splice(index, 2).slice(1);
  return value;
}
const issueId = option('--issue', 'issue-7');
const siteDir = path.resolve(REPO_ROOT, option('--site', 'static-site'));
const manuscriptPath = args[0];
if (!manuscriptPath) {
  console.error('用法：node web/scripts/compare-special-manuscript.mjs <manuscript.md>');
  process.exit(2);
}

const CATEGORIES = { UI设计: 'ui_design', AI前沿: 'ai_frontier', 设计经验: 'design_experience' };
const LINK_RE = /\[([^\]]+)\]\(([^)]+)\)/g;

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf-8'));
const lines = fs.readFileSync(manuscriptPath, 'utf-8').split('\n');

function section(prefix) {
  const start = lines.findIndex((line) => line.startsWith(prefix));
  if (start === -1) throw new Error(`原稿缺少章节 ${prefix}`);
  let end = lines.findIndex((line, i) => i > start && /^(### |## |---$)/.test(line));
  if (end === -1) end = lines.length;
  return { title: lines[start].replace(/^### /, ''), body: lines.slice(start + 1, end) };
}

const nonEmpty = (body) => body.filter((line) => line.trim());
const field = (body, name) => {
  const hit = body.find((line) => line.trim().startsWith(`- ${name}：`));
  if (!hit) throw new Error(`原稿缺少字段 ${name}`);
  return hit.trim().slice(`- ${name}：`.length);
};
const splitOnce = (text) => {
  const at = text.indexOf('：');
  return [text.slice(0, at), text.slice(at + 1)];
};

function parseInfographic(body) {
  const type = body.find((l) => l.startsWith('- 信息图（')).match(/（(\w+)）/)[1];
  const base = { type, title: field(body, '标题'), caption: field(body, '说明') };
  switch (type) {
    case 'flow':
      return { ...base, steps: field(body, '步骤').split(' → ') };
    case 'checklist':
      return { ...base, items: field(body, '条目').split(' / ') };
    case 'compare': {
      const side = (mark) => {
        const m = body.map((l) => l.trim().match(new RegExp(`^- ${mark}「(.+?)」：(.+)$`))).find(Boolean);
        return { title: m[1], items: m[2].split(' / ') };
      };
      return { ...base, left: side('左'), right: side('右') };
    }
    case 'architecture':
      return { ...base, layers: field(body, '层级').split(' / ') };
    default:
      throw new Error(`未知信息图类型 ${type}`);
  }
}

/** 把入库信息图还原成原稿的写法；原稿没有的附加文字会原样带出，成为差异。 */
function flattenInfographic(info) {
  if (!info) return {};
  const base = { type: info.type, title: info.title, caption: info.caption };
  const join = (item) => (item.desc ? `${item.title}：${item.desc}` : item.title);
  switch (info.type) {
    case 'flow':
      return { ...base, steps: info.steps.map(join) };
    case 'checklist':
      return { ...base, items: info.items.map(join) };
    case 'compare':
      return { ...base, left: info.left, right: info.right };
    case 'architecture':
      return {
        ...base,
        layers: info.layers.map(
          (l) => `${l.name}：${l.blocks.map((b) => (b.note ? `${b.name}（${b.note}）` : b.name)).join(' / ')}`,
        ),
      };
    default:
      return base;
  }
}

function parseArticles(body) {
  const out = [];
  let current = null;
  for (const line of body) {
    const head = line.match(/^#### (\d+)\. \[(.+)\]\((.+)\)$/);
    if (head) {
      current = { n: Number(head[1]), title: head[2], original_url: head[3], body: [] };
      out.push(current);
    } else if (line.startsWith('#### ')) {
      current = null;
    } else if (current) {
      current.body.push(line);
    }
  }
  return out.map(({ n, title, original_url, body: raw }) => {
    const content = nonEmpty(raw);
    const meta = content[0].split(' · ');
    const category = CATEGORIES[meta.pop()];
    const published_at = meta.pop();
    const notes = content.filter((l) => l.startsWith('（'));
    const zh = notes.map((l) => l.match(/^（中文标题建议：(.+)）$/)?.[1]).find(Boolean);
    const intro = content.slice(1).filter((l) => !l.startsWith('（') && !/^\s*- /.test(l)).join('\n\n');
    const kpStart = content.indexOf('- 核心要点：');
    const key_points = [];
    for (let i = kpStart + 1; content[i]?.startsWith('  - '); i += 1) {
      const [t, s] = splitOnce(content[i].slice(4));
      key_points.push({ title: t, summary: s });
    }
    return {
      n,
      zh,
      notes,
      fields: {
        title,
        original_url,
        source_name: meta.join(' · '),
        published_at,
        category,
        introduction: intro,
        focus_tags: field(content, '焦点标签').split('、'),
        key_points,
        infographic: parseInfographic(content),
        ued_takeaway: field(content, '落地启示'),
      },
    };
  });
}

function diff(expected, actual, where, out) {
  if (expected && typeof expected === 'object') {
    const keys = new Set([...Object.keys(expected), ...Object.keys(actual ?? {})]);
    for (const key of keys) diff(expected[key], actual?.[key], `${where}.${key}`, out);
    return;
  }
  if (expected !== actual) out.push({ where, expected, actual });
}

const cover = section('### 封面');
const lead = section('### 编者导语').body.join('\n').trim();
const review = section('### 壹');
const annual = section('### 贰');
const questionsSec = section('### 叁');
const notes = section('### 肆');
const articles = [...parseArticles(annual.body), ...parseArticles(questionsSec.body)];
const [, leadPart, turnPart] = field(cover.body, '主题句拆分（供前端映射）').match(/lead「(.+?)」turn「(.+?)」/);

const reviewLines = nonEmpty(review.body);
const table = reviewLines
  .filter((l) => /^\| 第/.test(l))
  .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
const prose = reviewLines.filter((l) => !l.startsWith('|'));
const threads = [];
for (let i = 2; i < prose.length; i += 2) {
  threads.push({ heading: prose[i].replace(/^\*\*|\*\*$/g, ''), body: prose[i + 1] });
}

const noteLines = nonEmpty(notes.body);
const questions = noteLines
  .filter((l) => /^\d+\. /.test(l))
  .map((l) => {
    const m = l.match(/^\d+\. \*\*(.+?)\*\* (.+)$/);
    return { title: m[1], body: m[2] };
  });
const skillsIntro = noteLines.find((l) => l.startsWith('可以搭配'));
const skillMap = noteLines
  .filter((l) => l.startsWith('- '))
  .map((l) => {
    const [scope, list] = splitOnce(l.slice(2));
    const skills = list.split('、').map((s) => {
      const m = s.match(/^(.+)（([a-z0-9-]+)）$/);
      return { id: m[2], label: m[1] };
    });
    const targets = scope.startsWith('问题') ? scope.match(/\d+/g).map(Number) : [];
    return { scope, skills, targets };
  });

const store = readJson(path.join(WEB_ROOT, 'data', 'store.json'));
const latest = readJson(path.join(siteDir, 'static-data', 'latest-issue.json')).data;
const issues = readJson(path.join(siteDir, 'static-data', 'issues.json')).data;
const index = readJson(path.join(siteDir, 'static-data', 'search-index.json')).articles;

const sources = [
  {
    name: 'web/data/store.json',
    issue: store.issues.find((i) => i.id === issueId),
    article: (id) => store.articles.find((a) => a.id === id),
  },
  {
    name: 'static-site/static-data',
    issue: latest?.id === issueId ? latest : issues.find((i) => i.id === issueId),
    article: (id) => index.find((hit) => hit.article.id === id)?.article,
  },
];

const diffs = [];
const adaptations = [];

for (const [sourceIndex, source] of sources.entries()) {
  const out = [];
  const { issue } = source;
  if (!issue) {
    diffs.push({ where: `${source.name} ${issueId}`, expected: issueId, actual: undefined });
    continue;
  }
  diff(field(cover.body, '刊名'), issue.title, 'issue.title', out);
  diff(lead, issue.cover_summary, 'issue.cover_summary', out);
  diff(articles.length, issue.article_ids.length, 'issue.article_ids.length', out);

  articles.forEach((expected, i) => {
    const id = issue.article_ids[i];
    const actual = source.article(id) ?? {};
    const fields = { ...expected.fields };
    if (expected.zh && actual.title === expected.zh) fields.title = expected.zh;
    const got = Object.fromEntries(Object.keys(fields).map((k) => [k, actual[k]]));
    got.infographic = flattenInfographic(actual.infographic);
    diff(fields, got, `${id}`, out);
  });

  const r = issue.editorial_retrospective ?? {};
  diff(review.title, r.source_title, 'retrospective.source_title', out);
  diff(prose[0], r.intro, 'retrospective.intro', out);
  diff(prose[1], r.threads_intro, 'retrospective.threads_intro', out);
  diff(
    table,
    (r.issues ?? []).map((row) => [row.source_label, row.publish_date, row.theme, String(row.article_count)]),
    'retrospective.issues',
    out,
  );
  diff(threads, (r.threads ?? []).map((t) => ({ heading: t.source_title, body: t.body })), 'retrospective.threads', out);
  threads.forEach((t, i) => {
    const stored = r.threads?.[i] ?? {};
    const expectedLinks = [...t.body.matchAll(LINK_RE)].map((m) => ({ label: m[1], original_url: m[2] }));
    diff(
      expectedLinks,
      (stored.source_links ?? []).map(({ label, original_url }) => ({ label, original_url })),
      `retrospective.threads.${i}.source_links`,
      out,
    );
    if (!t.body.includes(stored.summary ?? '\u0000')) {
      out.push({ where: `retrospective.threads.${i}.summary`, expected: '原稿摘句', actual: stored.summary });
    }
  });

  const n = issue.editorial_notes ?? {};
  diff(notes.title, n.source_title, 'notes.source_title', out);
  diff(noteLines[0], n.intro, 'notes.intro', out);
  diff(questions, (n.questions ?? []).map(({ title, body }) => ({ title, body })), 'notes.questions', out);
  questions.forEach((_, i) => {
    const expected = skillMap.filter((g) => g.targets.includes(i + 1)).flatMap((g) => g.skills);
    diff(expected, n.questions?.[i]?.skills, `notes.questions.${i}.skills`, out);
  });
  diff(
    skillMap.filter((g) => g.targets.length === 0).map((g) => ({ title: g.scope, skills: g.skills })),
    n.extra_skills,
    'notes.extra_skills',
    out,
  );
  diff(skillsIntro, n.skills_intro, 'notes.skills_intro', out);

  diffs.push(...out.map((d) => ({ ...d, where: `[${source.name}] ${d.where}` })));

  if (sourceIndex === 0) {
    const note = (where, expected, actual) => {
      if (expected !== actual) adaptations.push({ where, expected, actual });
    };
    note('issue.publish_date', field(cover.body, '发布日期'), issue.publish_date);
    note('retrospective.title', review.title, r.title);
    note('notes.title', notes.title, n.title);
    note('notes.footer', skillsIntro, n.footer);
    note('special_sections.0.title', annual.title, issue.special_sections?.[0]?.title);
    note('special_sections.1.title', questionsSec.title, issue.special_sections?.[1]?.title);
    table.forEach((row, i) => note(`retrospective.issues.${i}.number`, row[0], r.issues?.[i]?.number));
    threads.forEach((t, i) => note(`retrospective.threads.${i}.title`, t.heading, r.threads?.[i]?.title));
  }
}

// 主题句映射在前端代码里。
const editorial = fs.readFileSync(path.join(WEB_ROOT, 'src', 'lib', 'v3-editorial.ts'), 'utf-8');
const mapped = editorial.match(new RegExp(`'${issueId}':\\s*\\{\\s*headline:\\s*\\{\\s*lead:\\s*'([^']+)',\\s*turn:\\s*'([^']+)'`));
diff([leadPart, turnPart], mapped ? [mapped[1], mapped[2]] : [], 'cover.headline', diffs);

// 已导出 HTML 的可见文本。
function htmlText(route) {
  const file = path.join(siteDir, route, 'index.html');
  if (!fs.existsSync(file)) return { html: '', text: '' };
  const html = fs.readFileSync(file, 'utf-8');
  const text = html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
  return { html, text };
}
let rendered = 0;
function expectText(page, route, value) {
  rendered += 1;
  if (!page.text.includes(value)) diffs.push({ where: `[html] ${route}`, expected: value, actual: '（未找到）' });
}
function expectHref(page, route, href) {
  rendered += 1;
  const bare = href.replace(/\/$/, '');
  if (!new RegExp(`href="${bare}/?(\\?[^"]*)?"`).test(page.html)) {
    diffs.push({ where: `[html] ${route}`, expected: href, actual: '（链接未找到）' });
  }
}
const leaves = (v) => (v && typeof v === 'object' ? Object.values(v).flatMap(leaves) : [v]);

const issue = sources[0].issue;
const weeklyRoute = `weekly/${issueId}`;
const weekly = htmlText(weeklyRoute);
expectText(weekly, weeklyRoute, lead.split('\n\n')[0]);
expectText(weekly, weeklyRoute, field(cover.body, '主题句'));
expectText(weekly, weeklyRoute, prose[0]);
expectText(weekly, weeklyRoute, prose[1]);
table.forEach((row) => expectText(weekly, weeklyRoute, row[2]));
threads.forEach((t, i) => {
  expectText(weekly, weeklyRoute, splitOnce(t.heading)[1]);
  expectText(weekly, weeklyRoute, t.body.replace(LINK_RE, '$1'));
  for (const link of issue.editorial_retrospective.threads[i].source_links ?? []) {
    expectHref(weekly, weeklyRoute, link.href);
    if (!fs.existsSync(path.join(siteDir, link.href, 'index.html'))) {
      diffs.push({ where: `[html] ${link.href}`, expected: '站内页面', actual: '（不存在）' });
    }
  }
});
expectText(weekly, weeklyRoute, noteLines[0]);
questions.forEach((q) => leaves(q).forEach((v) => expectText(weekly, weeklyRoute, v)));
for (const skill of skillMap.flatMap((g) => g.skills)) {
  expectText(weekly, weeklyRoute, `对照技能「${skill.label}」`);
  expectHref(weekly, weeklyRoute, `/skills/${skill.id}/`);
  if (!fs.existsSync(path.join(siteDir, 'skills', skill.id, 'index.html'))) {
    diffs.push({ where: `[html] /skills/${skill.id}/`, expected: '站内页面', actual: '（不存在）' });
  }
}
// 文章页在浏览器端渲染，这里检查页面内嵌的 RSC 数据；渲染后的文本另由浏览器核对。
function rscPayload(html) {
  return [...html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)]
    .map((m) => JSON.parse(m[1]))
    .join('');
}
articles.forEach((a, i) => {
  const route = `article/${issue.article_ids[i]}`;
  const payload = rscPayload(htmlText(route).html);
  const { infographic, ...rest } = a.fields;
  const { layers, ...info } = infographic;
  for (const v of [...leaves(rest), ...leaves(info), ...(layers ?? []).flatMap(splitOnce)]) {
    rendered += 1;
    if (!payload.includes(JSON.stringify(v).slice(1, -1))) {
      diffs.push({ where: `[html] ${route}`, expected: v, actual: '（未找到）' });
    }
  }
});

const show = (d) => `  - ${d.where}\n      原稿：${d.expected ?? '（无）'}\n      实际：${d.actual ?? '（无）'}`;
console.log(`比对范围：导语 ${lead.split('\n\n').length} 段、文章 ${articles.length} 篇、线索 ${threads.length} 条、问题 ${questions.length} 个、技能 ${new Set(skillMap.flatMap((g) => g.skills.map((s) => s.id))).size} 项`);
console.log(`数据源：${sources.map((s) => s.name).join('、')}；HTML 检查 ${rendered} 项`);
console.log(`\n逐字差异：${diffs.length} 处`);
diffs.forEach((d) => console.log(show(d)));
console.log(`\n展示层适配：${adaptations.length} 处`);
adaptations.forEach((d) => console.log(show(d)));
console.log('\n原稿中未入库的编辑备注：');
articles.forEach((a) => a.notes.forEach((n) => console.log(`  - 第 ${a.n} 篇 ${n}`)));
process.exit(diffs.length ? 1 : 0);
