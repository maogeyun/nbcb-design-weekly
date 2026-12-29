#!/usr/bin/env node
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, '..');
const STORE_PATH = path.join(WEB_ROOT, 'data', 'store.json');
const BASE_URL = process.env.BASE_URL ?? 'http://127.0.0.1:3000';
const ARTIFACT_DIR = '/opt/cursor/artifacts';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function hideDevOverlay(page) {
  await page.evaluate(() => {
    document.querySelectorAll('nextjs-portal').forEach((node) => node.remove());
  });
}

async function login(page) {
  const res = await page.request.post(`${BASE_URL}/api/admin/session`, {
    data: {
      email: 'editor@nbcb.com',
      password: 'nbcb2026',
    },
  });
  if (!res.ok()) {
    throw new Error(`后台登录失败: ${res.status()}`);
  }
  await page.goto(`${BASE_URL}/admin/issues`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: '周刊列表' }).waitFor();
}

async function main() {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  const store = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
  const latest = [...store.issues]
    .filter((issue) => issue.status === 'published')
    .sort((a, b) => b.issue_number - a.issue_number)[0];
  const firstArticle = store.articles.find((article) => article.id === latest.article_ids[0]);
  const secondArticle = store.articles.find((article) => article.id === latest.article_ids[1]);
  const thirdArticle = store.articles.find((article) => article.id === latest.article_ids[2]);

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.addInitScript(() => {
    const hide = () => {
      document.querySelectorAll('nextjs-portal').forEach((node) => {
        node.style.display = 'none';
      });
    };
    hide();
    new MutationObserver(hide).observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  });

  try {
    await login(page);

    await page.goto(`${BASE_URL}/admin/issues/${latest.id}/edit`, {
      waitUntil: 'domcontentloaded',
    });
    await page.getByText('本期阅读主线').waitFor();

    for (let i = 0; i < 3; i += 1) {
      await page.getByRole('button', { name: '新增阅读主线' }).click();
    }
    const themeTitles = ['设计系统落地', '智能界面生成', '体验度量闭环'];
    const themeSubtitles = [
      '从规范到组件的协作路径',
      '模型如何现场拼装 UI',
      '用验证闭环守住体验质量',
    ];
    for (let i = 0; i < 3; i += 1) {
      await page.getByPlaceholder(`主线 ${i + 1} 标题`).fill(themeTitles[i]);
      await page.getByPlaceholder('主线副标题').nth(i).fill(themeSubtitles[i]);
    }

    await page.getByRole('checkbox', { name: secondArticle.title }).check();
    await page.getByRole('checkbox', { name: firstArticle.title }).check();
    await page.getByRole('checkbox', { name: thirdArticle.title }).check();
    await page.getByRole('button', { name: '保存周刊信息' }).click();
    await page.getByText('周刊信息已保存').waitFor();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByPlaceholder('主线 1 标题').waitFor();
    assert(
      (await page.getByPlaceholder('主线 1 标题').inputValue()) === themeTitles[0],
      '阅读主线刷新后未回显',
    );
    assert(
      await page.getByRole('checkbox', { name: secondArticle.title }).isChecked(),
      '重点精读刷新后未回显',
    );
    await page.getByText(`首推：${secondArticle.title}`).waitFor();
    await hideDevOverlay(page);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '01-admin-issue-edit.png'),
      fullPage: true,
    });

    await page.locator('button').filter({ hasText: /编\s*辑/ }).first().click();
    await page.getByText('适合关注标签').waitFor();
    const tagSelect = page.locator('.ant-drawer .ant-select').nth(2);
    await tagSelect.click();
    await tagSelect.locator('input').fill('智能UI');
    await page.keyboard.press('Enter');
    await tagSelect.locator('input').fill('设计系统');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: '新增要点' }).click();
    await page.getByRole('button', { name: '新增要点' }).click();
    await page.getByRole('button', { name: '新增要点' }).click();
    await page.getByPlaceholder('要点 1 标题').fill('预制卡片的边界');
    await page.getByPlaceholder('要点摘要').nth(0).fill('固定卡片难以覆盖比较和计算场景。');
    await page.getByPlaceholder('要点 2 标题').fill('模型现场拼装');
    await page.getByPlaceholder('要点摘要').nth(1).fill('给模型基础组件，由它按问题组合界面。');
    await page.getByPlaceholder('要点 3 标题').fill('设计工作前移');
    await page.getByPlaceholder('要点摘要').nth(2).fill('最终界面事先谁也没见过，规范要先于页面。');

    await page.locator('.ant-drawer .ant-select').nth(3).click();
    await page.locator('.ant-select-dropdown').getByText('同理心地图', { exact: true }).click();
    await page.keyboard.press('Escape');

    const intro = page.locator('.ant-drawer textarea').first();
    const originalIntro = await intro.inputValue();
    const markdownIntro = `${originalIntro.trim()}

## 智能 UI 的设计前移

智能界面把组件选择交给模型，设计师需要先定义可拼装的基础能力。

> 最终界面事先谁也没见过，设计工作因此前移了一步。

## 验证与协作

上线前要用真实任务检查生成界面是否可比较、可计算、可返回。
`;
    await intro.fill(markdownIntro);
    await page.getByText('支持 ## 小标题').waitFor();
    await page.locator('.ant-drawer button').filter({ hasText: /保\s*存/ }).click();
    await page.getByText('文章已保存').waitFor();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('button').filter({ hasText: /编\s*辑/ }).first().click();
    await page.getByText('智能UI', { exact: true }).waitFor();
    assert(
      (await page.getByPlaceholder('要点 1 标题').inputValue()) === '预制卡片的边界',
      '核心要点刷新后未回显',
    );
    await page.getByText('支持 ## 小标题').scrollIntoViewIfNeeded();
    await hideDevOverlay(page);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '02-admin-article-edit.png'),
    });
    await page.locator('.ant-drawer button').filter({ hasText: /取\s*消/ }).click();

    await page.goto(`${BASE_URL}/admin/skills`, { waitUntil: 'domcontentloaded' });
    const featuredSwitch = page.locator('.ant-table-row').filter({ hasText: '同理心地图' }).locator('.ant-switch');
    await featuredSwitch.click();
    await page.reload({ waitUntil: 'domcontentloaded' });
    const switched = page.locator('.ant-table-row').filter({ hasText: '同理心地图' }).locator('.ant-switch');
    assert(await switched.getAttribute('aria-checked') === 'true', '技能 featured 刷新后未回显');
    await hideDevOverlay(page);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '03-admin-skills-featured.png'),
      fullPage: true,
    });

    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await page.getByText('本期阅读主线').waitFor();
    await page.getByText('设计系统落地').waitFor();
    await page.getByText('本期重点精读').waitFor();
    await page.locator('.v2-article-card--lead').getByText(secondArticle.title).waitFor();
    await page.locator('.v2-skill-banner').getByText('同理心地图', { exact: true }).waitFor();
    await hideDevOverlay(page);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '04-frontend-home-v2-fields.png'),
      fullPage: true,
    });

    await page.goto(`${BASE_URL}/article/${firstArticle.id}`, { waitUntil: 'domcontentloaded' });
    await page.getByText('本文目录').waitFor();
    await page.locator('.v2-read-body').getByText('智能 UI 的设计前移').waitFor();
    await page.locator('.v2-keypoint-card').getByText('预制卡片的边界').waitFor();
    await page.getByText('智能UI', { exact: true }).waitFor();
    await page.getByText('关联 UED 技能').waitFor();
    await page.locator('.v2-related-skill').getByText('同理心地图', { exact: true }).waitFor();
    const returnButtons = page.getByText(`返回第 ${latest.issue_number} 期`);
    assert((await returnButtons.count()) === 1, '第 1 篇文章出现了重复的返回期次按钮');
    await page.locator('.v2-pager').getByText(`返回第 ${latest.issue_number} 期`).waitFor();
    await page.locator('.v2-read-body blockquote').waitFor();
    const heading = page.locator('.v2-read-body h2').filter({ hasText: '智能 UI 的设计前移' });
    const headingId = await heading.getAttribute('id');
    assert(headingId, '## 小标题未生成锚点 id');
    const tocHref = await page.locator('.v2-toc-link').filter({ hasText: '智能 UI 的设计前移' }).getAttribute('href');
    assert(tocHref === `#${headingId}`, '目录锚点与正文 heading id 不一致');
    await hideDevOverlay(page);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '05-frontend-article-detail-p2.png'),
      fullPage: true,
    });

    console.log('[e2e-admin-optional-fields] passed');
  } finally {
    await browser.close();
  }
}

await main();
