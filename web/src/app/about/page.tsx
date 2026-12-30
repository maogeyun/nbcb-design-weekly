import type { Metadata } from 'next';
import Link from 'next/link';
import { getPublishedIssues } from '@/lib/store';
import { getSkills } from '@/lib/skills-store';
import { formatIssueLabel, padIssueNumber } from '@/lib/v2-content';
import { CATEGORY_LABELS } from '@/lib/constants';
import { pageTitle } from '@/lib/page-title';
import { SectionHead } from '@/components/v3/PrintMarks';
import { ArrowRight } from '@/components/v3/V3Arrows';

export const metadata: Metadata = {
  title: { absolute: pageTitle('关于周刊') },
};

const SOURCE_CARDS = [
  { name: 'Figma Blog', note: '设计工具' },
  { name: 'NN/g（尼尔森诺曼）', note: '可用性探究' },
  { name: 'UX Collective', note: '交互洞察' },
  { name: 'Smashing Magazine', note: '前端与体验' },
  { name: '优设网 UISDC', note: '国内一线' },
  { name: '淘宝设计 / 阿里 UED', note: '大厂实践' },
  { name: 'Apple Design', note: '平台规范' },
  { name: '国际金融机构设计博客', note: '金融体验' },
] as const;

const COLUMNS = [
  {
    key: 'ui_design',
    tone: 'ui',
    en: 'Interface',
    desc: '关注组件规范、Design Tokens、视觉语言打磨与多端一致性体验实践。',
  },
  {
    key: 'design_experience',
    tone: 'exp',
    en: 'Practice',
    desc: '精选复杂业务重构、用户研究洞察、评审机制与设计团队协作复盘。',
  },
  {
    key: 'ai_frontier',
    tone: 'ai',
    en: 'Frontier',
    desc: '追踪生成式界面、智能体交互模式、人机协同边界与 AI 辅助设计流。',
  },
] as const;

export default function AboutPage() {
  const issues = getPublishedIssues().filter((issue) => issue.status === 'published');
  const skills = getSkills();
  const latest = issues[0] ?? null;
  const articleTotal = issues.reduce((sum, issue) => sum + issue.article_count, 0);

  const steps = [
    { title: '浏览精选', desc: '每周筛选一线设计资讯与实践案例，过滤噪音，聚焦高价值主题。' },
    { title: '形成判断', desc: '提供 150–300 字 AI 辅助摘要与编辑策展引言，快速判断是否值得深读。' },
    { title: '沉淀方法', desc: `一键直达原作者原文，并联动 ${skills.length} 项设计技能库辅助项目落地。` },
  ];

  return (
    <div className="v2-page v3-about">
      <section className="v2-about-hero">
        <div className="v3-about__intro">
          <p className="v3-meta">COLOPHON / ABOUT MOYU WEEKLY</p>
          <h1 className="v2-page-title">
            关于摸鱼周刊 <em lang="en">About</em>
          </h1>
          <p className="v2-page-desc">
            摸鱼周刊面向设计师及关注设计趋势的读者，每周精选 UI 设计、设计经验与 AI
            前沿领域的公开文章，提供 AI 辅助引言与原文链接，帮助大家在有限时间内完成「浏览 → 判断 → 深读」。
          </p>
        </div>
        <ol className="v3-about__steps">
          {steps.map((step, index) => (
            <li key={step.title}>
              <span>{padIssueNumber(index + 1)}</span>
              <div>
                <strong>{step.title}</strong>
                <p>{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="v2-about-card">
        <SectionHead
          title="三大栏目"
          en="Sections"
          extra={<span className="v2-section-meta">兼顾视觉细节、工程化经验与 AI 交互演进</span>}
        />
        <div className="v2-about-columns">
          {COLUMNS.map((column, index) => (
            <Link
              key={column.key}
              href={`/archive?category=${column.key}`}
              className={`v2-about-column v2-about-column--${column.tone}`}
            >
              <span className="v3-about-col__top">
                <i aria-hidden="true" />
                {padIssueNumber(index + 1)} / {column.en}
              </span>
              <strong>{CATEGORY_LABELS[column.key]}</strong>
              <p>{column.desc}</p>
              <span className="v2-about-column__more">查看{CATEGORY_LABELS[column.key]}归档 <ArrowRight /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="v2-about-card">
        <SectionHead title="出版数据" en="By the numbers" />
        <div className="v2-stat-row v3-about-stats">
          <div className="v2-stat-card">
            <strong>{padIssueNumber(issues.length)} 期</strong>
            <span>已发布周刊</span>
          </div>
          <div className="v2-stat-card">
            <strong>{articleTotal}</strong>
            <span>精选文章</span>
          </div>
          <div className="v2-stat-card">
            <strong>{skills.length}</strong>
            <span>技能工具</span>
          </div>
          <div className="v2-stat-card">
            <strong>每周一期</strong>
            <span>更新节奏</span>
          </div>
        </div>
      </section>

      <div className="v2-about-layout">
        <section className="v2-about-card">
          <SectionHead title="内容来源白名单" en="Sources" />
          <p className="v2-page-desc">
            收录文章均来自互联网公开发布渠道，经编辑策展审核后发布。以下为周刊高频精选的代表来源：
          </p>
          <table className="v2-source-grid v3-source-table">
            <thead>
              <tr>
                <th scope="col">编号</th>
                <th scope="col">来源</th>
                <th scope="col">侧重</th>
              </tr>
            </thead>
            <tbody>
              {SOURCE_CARDS.map((source, index) => (
                <tr className="v2-source-card" key={source.name}>
                  <td>{padIssueNumber(index + 1)}</td>
                  <td>{source.name}</td>
                  <td>{source.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <aside className="v2-about-side">
          <section className="v2-side-card">
            <h2>出版信息</h2>
            <div className="v2-meta-list">
              <div>
                <span>更新节奏</span>
                <span>每周固定更新一期</span>
              </div>
              <div>
                <span>策展团队</span>
                <span>摸鱼周刊编辑团队</span>
              </div>
              <div>
                <span>多端阅读</span>
                <span>PC 桌面端 · 移动端 H5</span>
              </div>
            </div>
          </section>
          <section className="v2-side-card v3-about-feedback">
            <h2>内容建议与反馈</h2>
            <p className="v2-page-desc">
              欢迎推荐一线设计好文、补充来源白名单，或反馈外链失效与摘要纠偏问题：
            </p>
            <Link href="/search" className="v2-about-feedback v3-text-link">
              <span>前往全站检索，反馈内容建议或链接问题&nbsp;<ArrowRight /></span>
            </Link>
            {latest ? (
              <Link href={`/weekly/${latest.id}`} className="v2-btn v2-btn--primary">
                浏览最新一期（{formatIssueLabel(latest)}）
              </Link>
            ) : null}
            <Link href="/skills" className="v2-btn v2-btn--ghost">
              探索 {skills.length} 项设计技能库
            </Link>
          </section>
        </aside>
      </div>

      <section className="v2-about-copyright">
        <h2>版权与 AI 辅助摘要声明</h2>
        <p>
          本站仅提供编辑策展与 AI 辅助摘要（150–300 字），不拥有原文著作权，不全文转载。如需阅读完整内容，请通过「阅读原文」访问原作者页面。若您是版权方且认为收录不当，请联系摸鱼周刊编辑团队处理。
        </p>
      </section>
    </div>
  );
}
