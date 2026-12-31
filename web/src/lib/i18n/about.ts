import type { Locale } from './locale';

export const ABOUT_EMAIL = 'yunduan@mail.grokbot.com';

interface Item {
  title: string;
  desc: string;
}

export interface AboutCopy {
  kicker: string;
  titleLead: string;
  titleTurn: string;
  lead: string;
  leadSkills: (n: number) => string;
  inboxLabel: string;
  inboxSectionLabel: string;
  sendMail: string;
  copyEmail: string;
  copyEmailLong: string;
  copied: string;
  posterTape: string;
  posterSkills: string;
  posterSkillsEn: string;
  posterDownload: string;
  posterIssues: string;
  posterArticles: string;
  posterLangs: string;
  posterLangNote: string;
  posterEdition: string;
  posterStamp: string;
  publishIndex: string;
  publishTitle: string;
  publishItems: (n: number) => Item[];
  criteriaIndex: string;
  criteriaTitle: string;
  criteria: Item[];
  contactIndex: string;
  contactTitle: string;
  contactBody: string;
  scenes: Item[];
}

export const ABOUT_I18N: Record<Locale, AboutCopy> = {
  zh: {
    kicker: 'ABOUT · 编辑部手记',
    titleLead: '做一份可以反复翻看的',
    titleTurn: '设计方法与判断档案。',
    lead: '每周围绕 UI 设计、设计实践与 AI 前沿做精读，留下可以反复翻看的判断，而不是一次性的资讯流。',
    leadSkills: (n) => `同时沉淀可下载的 ${n} 项设计技能库，把方法、清单与案例收进同一份刊物档案。`,
    inboxLabel: 'GROK 编辑部邮箱',
    inboxSectionLabel: 'GROK 专属联络邮箱 · EDITORIAL INBOX',
    sendMail: '发送邮件',
    copyEmail: '复制邮箱',
    copyEmailLong: '复制邮箱地址',
    copied: '已复制',
    posterTape: 'ATELIER RISO · ISSUE 01+SP',
    posterSkills: '项设计技能',
    posterSkillsEn: 'DESIGN SKILLS',
    posterDownload: 'DOWNLOADABLE .MD',
    posterIssues: '期发行',
    posterArticles: '篇精读',
    posterLangs: '中 · EN · 日',
    posterLangNote: '三语同构',
    posterEdition: 'TRILINGUAL EDITION',
    posterStamp: 'V3.0',
    publishIndex: '01 · 刊物构成',
    publishTitle: 'WHAT WE PUBLISH',
    publishItems: (n) => [
      {
        title: '每周精选',
        desc: '每周从 UI 设计、设计实践与 AI 前沿选出值得反复阅读的文章，配编辑判断与原文入口。',
      },
      {
        title: '设计技能库',
        desc: `把可复用的方法、清单与 Skill 收成 ${n} 项索引，方便在项目里直接取用。`,
      },
      {
        title: '多语与蓝图体系',
        desc: '以蓝图压印的编辑视觉统一中、英、日三语阅读，让刊物在不同语言里保持同一套判断。',
      },
    ],
    criteriaIndex: '02 · 选稿口径',
    criteriaTitle: 'EDITORIAL PRINCIPLES',
    criteria: [
      { title: '重判断，轻搬运', desc: '只收录能形成判断的文章。摘要服务于取舍，不替代原文。' },
      { title: '图文同构，拿来即用', desc: '图示、清单与正文对齐，读完就能带回项目里使用。' },
      { title: '持续归档，可检索', desc: '每一期进入归档与技能索引，方便按主题回看，而不是沉在时间线底部。' },
      { title: '开放交流，共创演进', desc: '欢迎投稿、勘误与方法补充，刊物随读者的反馈继续修订。' },
    ],
    contactIndex: '03 · 联系我们',
    contactTitle: 'CONTACT & SUBMISSIONS',
    contactBody: '通过 Grok 邮箱直达编辑部，欢迎投稿、推荐好文、提交勘误或交流设计方法。',
    scenes: [
      { title: '投稿与选题推荐', desc: '附文章链接与推荐理由即可' },
      { title: '技能库补充', desc: '共创 {n}+ 设计方法与 .md Skill' },
      { title: '勘误与多语反馈', desc: '中/英/日文案、链接与排版纠错' },
      { title: '交流与合作', desc: '设计体系、AI 工作流交流与合作洽谈' },
    ],
  },
  en: {
    kicker: 'ABOUT · Editors’ notes',
    titleLead: 'A design archive',
    titleTurn: 'you can return to.',
    lead: 'Each week we read closely across UI design, design practice and the AI frontier, and keep judgments you can reopen, not a one-time news feed.',
    leadSkills: (n) => `We also keep ${n} downloadable design skills in the same archive, so methods, checklists and cases stay together.`,
    inboxLabel: 'GROK EDITORIAL INBOX',
    inboxSectionLabel: 'GROK EDITORIAL INBOX',
    sendMail: 'Send email',
    copyEmail: 'Copy email',
    copyEmailLong: 'Copy email address',
    copied: 'Copied',
    posterTape: 'ATELIER RISO · ISSUE 01+SP',
    posterSkills: 'design skills',
    posterSkillsEn: 'DESIGN SKILLS',
    posterDownload: 'DOWNLOADABLE .MD',
    posterIssues: 'issues',
    posterArticles: 'close reads',
    posterLangs: 'ZH · EN · JA',
    posterLangNote: 'Same structure',
    posterEdition: 'TRILINGUAL EDITION',
    posterStamp: 'V3.0',
    publishIndex: '01 · What we publish',
    publishTitle: 'WHAT WE PUBLISH',
    publishItems: (n) => [
      {
        title: 'Weekly picks',
        desc: 'Each week we choose articles on UI design, design practice and the AI frontier that are worth rereading, with an editorial take and a link to the original.',
      },
      {
        title: 'Design skills',
        desc: `Reusable methods, checklists and Skills live in a ${n}-item index you can take straight into a project.`,
      },
      {
        title: 'Languages & blueprint',
        desc: 'A blueprint-print editorial system holds Chinese, English and Japanese together, so the same judgment reads across languages.',
      },
    ],
    criteriaIndex: '02 · How we choose',
    criteriaTitle: 'EDITORIAL PRINCIPLES',
    criteria: [
      { title: 'Judgment over reprint', desc: 'We keep pieces that form a judgment. Summaries help you choose; they do not replace the original.' },
      { title: 'Text and figure, ready to use', desc: 'Diagrams, checklists and body copy stay aligned, so you can take them back to the project.' },
      { title: 'Archive that stays searchable', desc: 'Every issue enters the archive and skill index, so you can return by theme instead of sinking to the bottom of a timeline.' },
      { title: 'Open exchange, shared revision', desc: 'Submissions, corrections and method notes are welcome. The issue keeps revising with reader feedback.' },
    ],
    contactIndex: '03 · Contact',
    contactTitle: 'CONTACT & SUBMISSIONS',
    contactBody: 'Write to the Grok inbox to reach the editors. Pitches, article tips, corrections and notes on design method are all welcome.',
    scenes: [
      { title: 'Pitch or topic tip', desc: 'A link and a short reason are enough' },
      { title: 'Add to the skill library', desc: 'Co-build {n}+ methods and .md Skills' },
      { title: 'Corrections & languages', desc: 'Copy, links and layout in ZH / EN / JA' },
      { title: 'Talk or collaborate', desc: 'Design systems, AI workflows and joint work' },
    ],
  },
  ja: {
    kicker: 'ABOUT · 編集部ノート',
    titleLead: '何度でも開ける、',
    titleTurn: 'デザインの判断アーカイブ。',
    lead: '毎週、UIデザイン、デザイン実践、AI最前線を精読し、一度きりの情報ではなく、あとから開き直せる判断を残します。',
    leadSkills: (n) => `あわせてダウンロードできる${n}のデザインスキルを同じ誌面アーカイブに収め、手法、チェックリスト、事例をひとまとめにします。`,
    inboxLabel: 'GROK 編集部メール',
    inboxSectionLabel: 'GROK 編集部メール · EDITORIAL INBOX',
    sendMail: 'メールを送る',
    copyEmail: 'メールをコピー',
    copyEmailLong: 'メールアドレスをコピー',
    copied: 'コピー済み',
    posterTape: 'ATELIER RISO · ISSUE 01+SP',
    posterSkills: 'デザインスキル',
    posterSkillsEn: 'DESIGN SKILLS',
    posterDownload: 'DOWNLOADABLE .MD',
    posterIssues: '号発行',
    posterArticles: '本の精読',
    posterLangs: '中 · EN · 日',
    posterLangNote: '三言語で同じ構成',
    posterEdition: 'TRILINGUAL EDITION',
    posterStamp: 'V3.0',
    publishIndex: '01 · 誌面の構成',
    publishTitle: 'WHAT WE PUBLISH',
    publishItems: (n) => [
      {
        title: '毎週の厳選',
        desc: 'UIデザイン、デザイン実践、AI最前線から、何度でも読み返せる記事を選び、編集部の判断と元記事への入口を添えます。',
      },
      {
        title: 'デザインスキル集',
        desc: `再利用できる手法、チェックリスト、Skillを${n}件の索引にまとめ、案件ですぐ取り出せるようにします。`,
      },
      {
        title: '多言語と設計図',
        desc: '設計図を刷り込む編集ビジュアルで中・英・日の読みを揃え、言語が変わっても同じ判断が残るようにします。',
      },
    ],
    criteriaIndex: '02 · 選定の基準',
    criteriaTitle: 'EDITORIAL PRINCIPLES',
    criteria: [
      { title: '判断を残し、転載しない', desc: '判断が立ち上がる記事だけを載せます。要約は取捨のためのもので、原文の代わりにはしません。' },
      { title: '図と文を揃え、すぐ使う', desc: '図、チェックリスト、本文を揃え、読み終えたら案件へ持ち帰れるようにします。' },
      { title: 'アーカイブし、探せる', desc: '毎号をアーカイブとスキル索引へ入れ、時系列の底に沈まずテーマから戻れるようにします。' },
      { title: '開いて交わり、共に直す', desc: '投稿、訂正、手法の補足を歓迎し、読者の声に合わせて誌面を更新します。' },
    ],
    contactIndex: '03 · お問い合わせ',
    contactTitle: 'CONTACT & SUBMISSIONS',
    contactBody: 'Grokメールから編集部へ直接届きます。投稿、記事の推薦、訂正、デザイン手法の相談を歓迎します。',
    scenes: [
      { title: '投稿とテーマの推薦', desc: '記事リンクと推薦理由があれば足ります' },
      { title: 'スキル集の補完', desc: '{n}+の手法と.md Skillを共につくる' },
      { title: '訂正と多言語の指摘', desc: '中/英/日の文言、リンク、組版の誤り' },
      { title: '交流と協働', desc: 'デザイン体系、AIワークフローの相談と協働' },
    ],
  },
};
