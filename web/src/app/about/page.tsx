'use client';

export default function AboutPage() {
  return (
    <div className="v2-page">
      <div>
        <h1 className="v2-page-title">关于设计周刊</h1>
        <p className="v2-page-desc">宁波银行 UED 每周设计资讯与方法沉淀。</p>
      </div>

      <section className="v2-glass-2" style={{ padding: 28, borderRadius: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <section>
            <h2 className="v2-section-title" style={{ fontSize: 18, marginBottom: 8 }}>
              周刊宗旨
            </h2>
            <p className="v2-page-desc" style={{ lineHeight: 1.8 }}>
              宁波银行设计周刊面向 UED 团队及关注设计趋势的同事，每周精选 UI 设计、设计经验与
              AI 前沿领域的公开文章，提供 AI 辅助引言与原文链接，帮助大家在有限时间内完成
              「浏览 → 判断 → 深读」。
            </p>
          </section>

          <section>
            <h2 className="v2-section-title" style={{ fontSize: 18, marginBottom: 8 }}>
              内容来源
            </h2>
            <p className="v2-page-desc" style={{ lineHeight: 1.8 }}>
              收录文章均来自互联网公开发布渠道（如 Figma Blog、NN/g、优设、UX Collective
              等），经编辑策展审核后发布。详见项目文档「来源白名单」。
            </p>
          </section>

          <section>
            <h2 className="v2-section-title" style={{ fontSize: 18, marginBottom: 8 }}>
              版权声明
            </h2>
            <p className="v2-page-desc" style={{ lineHeight: 1.8 }}>
              本站仅提供编辑策展与 AI 辅助摘要（150–300 字），不拥有原文著作权，不全文转载。
              如需阅读完整内容，请通过「阅读原文」访问原作者页面。若您是版权方且认为收录不当，
              请联系宁波银行 UED 团队处理。
            </p>
          </section>

          <section>
            <h2 className="v2-section-title" style={{ fontSize: 18, marginBottom: 8 }}>
              反馈
            </h2>
            <p className="v2-page-desc">内容建议或链接问题反馈：UED 团队内部渠道</p>
          </section>
        </div>
      </section>
    </div>
  );
}
