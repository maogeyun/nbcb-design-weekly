import type { Metadata } from 'next';
import Link from 'next/link';
import { getPublishedIssues } from '@/lib/store';
import { getSkills } from '@/lib/skills-store';
import { formatIssueLabel, padIssueNumber } from '@/lib/v2-content';
import { pageTitle } from '@/lib/page-title';
import { SiteBrandLogo } from '@/components/layout/SiteBrandLogo';
import { IconArrowRight } from '@/components/v2/PublicIcons';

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

export default function AboutPage() {
  const issues = getPublishedIssues().filter((issue) => issue.status === 'published');
  const skills = getSkills();
  const latest = issues[0] ?? null;
  const articleTotal = issues.reduce((sum, issue) => sum + issue.article_count, 0);

  return (
    <div className="v2-page">
      <section className="v2-about-hero v2-glass-3">
        <div className="v2-about-hero__top">
          <SiteBrandLogo height={36} />
          <span className="v2-chip v2-chip--neutral">UED 体验设计中心 · 每周内部设计出版物</span>
        </div>
        <h1 className="v2-page-title">关于宁波银行设计周刊</h1>
        <p className="v2-page-desc" style={{ lineHeight: 1.8, maxWidth: 760 }}>
          宁波银行设计周刊面向 UED 团队及关注设计趋势的同事，每周精选 UI 设计、设计经验与 AI
          前沿领域的公开文章，提供 AI 辅助引言与原文链接，帮助大家在有限时间内完成「浏览 → 判断 → 深读」。
        </p>
        <div className="v2-keypoint-grid">
          <article className="v2-keypoint-card v2-glass-2">
            <strong>01 浏览精选</strong>
            <p>每周筛选一线设计资讯与实践案例，过滤噪音，聚焦高价值主题。</p>
          </article>
          <article className="v2-keypoint-card v2-glass-2">
            <strong>02 形成判断</strong>
            <p>提供 150–300 字 AI 辅助摘要与编辑策展引言，快速判断是否值得深读。</p>
          </article>
          <article className="v2-keypoint-card v2-glass-2">
            <strong>03 沉淀方法</strong>
            <p>一键直达原作者原文，并联动 {skills.length} 项 UED 设计技能库辅助项目落地。</p>
          </article>
        </div>
      </section>

      <div className="v2-about-layout">
        <div className="v2-about-main">
          <section className="v2-glass-2 v2-about-card">
            <h2 className="v2-section-title" style={{ fontSize: 20 }}>
              周刊宗旨与三大栏目
            </h2>
            <p className="v2-page-desc">围绕团队日常高频关注的三个领域稳定选文，兼顾视觉细节、工程化经验与 AI 交互演进</p>
            <div className="v2-about-columns">
              <Link href="/archive?category=ui_design" className="v2-about-column v2-about-column--ui">
                <strong>UI 设计</strong>
                <p>关注组件规范、Design Tokens、视觉语言打磨与多端一致性体验实践。</p>
                <span className="v2-about-column__more">
                  查看 UI 设计归档
                  <IconArrowRight size={14} />
                </span>
              </Link>
              <Link
                href="/archive?category=design_experience"
                className="v2-about-column v2-about-column--exp"
              >
                <strong>设计经验</strong>
                <p>精选复杂业务重构、用户研究洞察、评审机制与设计团队协作复盘。</p>
                <span className="v2-about-column__more">
                  查看设计经验归档
                  <IconArrowRight size={14} />
                </span>
              </Link>
              <Link href="/archive?category=ai_frontier" className="v2-about-column v2-about-column--ai">
                <strong>AI 前沿</strong>
                <p>追踪生成式界面、智能体交互模式、人机协同边界与 AI 辅助设计流。</p>
                <span className="v2-about-column__more">
                  查看 AI 前沿归档
                  <IconArrowRight size={14} />
                </span>
              </Link>
            </div>
          </section>

          <section className="v2-glass-2 v2-about-card">
            <h2 className="v2-section-title" style={{ fontSize: 20 }}>
              内容来源白名单
            </h2>
            <p className="v2-page-desc">
              收录文章均来自互联网公开发布渠道，经编辑策展审核后发布。以下为周刊高频精选的代表来源：
            </p>
            <div className="v2-source-grid">
              {SOURCE_CARDS.map((source) => (
                <div className="v2-source-card" key={source.name}>
                  <strong>{source.name}</strong>
                  <span>{source.note}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="v2-about-copyright v2-glass-2">
            <h2>版权与 AI 辅助摘要声明</h2>
            <p>
              本站仅提供编辑策展与 AI 辅助摘要（150–300 字），不拥有原文著作权，不全文转载。如需阅读完整内容，请通过「阅读原文」访问原作者页面。若您是版权方且认为收录不当，请联系宁波银行 UED 团队处理。
            </p>
          </section>
        </div>

        <aside className="v2-about-side">
          <section className="v2-glass-2 v2-about-card">
            <h2 className="v2-section-title" style={{ fontSize: 18 }}>
              出版数据与节奏
            </h2>
            <div className="v2-stat-row">
              <div className="v2-stat-card v2-glass-3">
                <strong>{padIssueNumber(issues.length)} 期</strong>
                <span>已发布周刊</span>
              </div>
              <div className="v2-stat-card v2-glass-2">
                <strong>{articleTotal}</strong>
                <span>精选文章</span>
              </div>
              <div className="v2-stat-card v2-glass-2">
                <strong>{skills.length}</strong>
                <span>技能工具</span>
              </div>
            </div>
            <div className="v2-meta-list" style={{ marginTop: 16 }}>
              <div>
                <span>更新节奏</span>
                <span>每周固定更新一期</span>
              </div>
              <div>
                <span>策展团队</span>
                <span>宁波银行 UED 体验设计中心</span>
              </div>
              <div>
                <span>多端阅读</span>
                <span>PC 桌面端 · 移动端 H5</span>
              </div>
            </div>
          </section>

          <section className="v2-glass-3 v2-about-card">
            <h2 className="v2-section-title" style={{ fontSize: 18 }}>
              内容建议与反馈
            </h2>
            <p className="v2-page-desc">
              欢迎推荐一线设计好文、补充来源白名单，或反馈外链失效与摘要纠偏问题：
            </p>
            <Link href="/search" className="v2-about-feedback">
              前往全站检索，反馈内容建议或链接问题
              <IconArrowRight size={14} />
            </Link>
            {latest ? (
              <Link href={`/weekly/${latest.id}`} className="v2-btn v2-btn--primary">
                浏览最新一期（{formatIssueLabel(latest)}）
                <IconArrowRight size={14} />
              </Link>
            ) : null}
            <Link href="/skills" className="v2-btn v2-btn--ghost">
              探索 {skills.length} 项设计技能库
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
