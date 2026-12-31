import type { ArticleCategory } from '@/types';
import type { Locale } from './locale';

interface Item {
  title: string;
  desc: string;
}

export interface AboutCopy {
  title: string;
  intro: string;
  steps: (skills: number) => Item[];
  sections: string;
  sectionsMeta: string;
  columns: Record<ArticleCategory, string>;
  columnLink: (category: string) => string;
  numbers: string;
  issueStat: (n: string) => string;
  statIssues: string;
  statArticles: string;
  statSkills: string;
  cadence: string;
  cadenceLabel: string;
  sources: string;
  sourcesIntro: string;
  sourceHead: [string, string, string];
  sourceRows: [string, string][];
  publishing: string;
  publishingRows: [string, string][];
  feedback: string;
  feedbackIntro: string;
  feedbackLink: string;
  latest: (label: string) => string;
  explore: (n: number) => string;
  copyright: string;
  copyrightBody: string;
}

export const ABOUT_I18N: Record<Locale, AboutCopy> = {
  zh: {
    title: '关于摸鱼周刊',
    intro:
      '摸鱼周刊面向设计师及关注设计趋势的读者，每周精选 UI 设计、设计经验与 AI 前沿领域的公开文章，提供 AI 辅助引言与原文链接，帮助大家在有限时间内完成「浏览 → 判断 → 深读」。',
    steps: (n) => [
      { title: '浏览精选', desc: '每周筛选一线设计资讯与实践案例，过滤噪音，聚焦高价值主题。' },
      { title: '形成判断', desc: '提供 150–300 字 AI 辅助摘要与编辑策展引言，快速判断是否值得深读。' },
      { title: '沉淀方法', desc: `一键直达原作者原文，并联动 ${n} 项设计技能库辅助项目落地。` },
    ],
    sections: '三大栏目',
    sectionsMeta: '兼顾视觉细节、工程化经验与 AI 交互演进',
    columns: {
      ui_design: '关注组件规范、Design Tokens、视觉语言打磨与多端一致性体验实践。',
      design_experience: '精选复杂业务重构、用户研究洞察、评审机制与设计团队协作复盘。',
      ai_frontier: '追踪生成式界面、智能体交互模式、人机协同边界与 AI 辅助设计流。',
    },
    columnLink: (c) => `查看${c}归档`,
    numbers: '出版数据',
    issueStat: (n) => `${n} 期`,
    statIssues: '已发布周刊',
    statArticles: '精选文章',
    statSkills: '技能工具',
    cadence: '每周一期',
    cadenceLabel: '更新节奏',
    sources: '内容来源白名单',
    sourcesIntro: '收录文章均来自互联网公开发布渠道，经编辑策展审核后发布。以下为周刊高频精选的代表来源：',
    sourceHead: ['编号', '来源', '侧重'],
    sourceRows: [
      ['Figma Blog', '设计工具'],
      ['NN/g（尼尔森诺曼）', '可用性探究'],
      ['UX Collective', '交互洞察'],
      ['Smashing Magazine', '前端与体验'],
      ['优设网 UISDC', '国内一线'],
      ['淘宝设计 / 阿里 UED', '大厂实践'],
      ['Apple Design', '平台规范'],
      ['国际金融机构设计博客', '金融体验'],
    ],
    publishing: '出版信息',
    publishingRows: [
      ['更新节奏', '每周固定更新一期'],
      ['策展团队', '摸鱼周刊编辑团队'],
      ['多端阅读', 'PC 桌面端 · 移动端 H5'],
    ],
    feedback: '内容建议与反馈',
    feedbackIntro: '欢迎推荐一线设计好文、补充来源白名单，或反馈外链失效与摘要纠偏问题：',
    feedbackLink: '前往全站检索，反馈内容建议或链接问题',
    latest: (label) => `浏览最新一期（${label}）`,
    explore: (n) => `探索 ${n} 项设计技能库`,
    copyright: '版权与 AI 辅助摘要声明',
    copyrightBody:
      '本站仅提供编辑策展与 AI 辅助摘要（150–300 字），不拥有原文著作权，不全文转载。如需阅读完整内容，请通过「阅读原文」访问原作者页面。若您是版权方且认为收录不当，请联系摸鱼周刊编辑团队处理。',
  },
  en: {
    title: 'About Moyu Weekly',
    intro:
      'Moyu Weekly is for designers and anyone following design trends. Each week we pick public articles on UI design, design practice and the AI frontier, with AI-assisted intros and links to the originals, so you can browse → decide → read deeply in the time you have.',
    steps: (n) => [
      { title: 'Browse the picks', desc: 'We sift through frontline design news and case studies each week to cut the noise and focus on what matters.' },
      { title: 'Form a view', desc: 'Short AI-assisted summaries and editorial intros help you decide quickly what deserves a closer read.' },
      { title: 'Build your toolkit', desc: `Jump straight to the author's original, and use ${n} design skills to put ideas to work.` },
    ],
    sections: 'Three sections',
    sectionsMeta: 'Visual detail, engineering know-how and evolving AI interaction',
    columns: {
      ui_design: 'Component guidelines, design tokens, refined visual language and consistent experiences across devices.',
      design_experience: 'Redesigns of complex products, user research insights, review practices and lessons from team collaboration.',
      ai_frontier: 'Generative interfaces, agent interaction patterns, the limits of human-AI collaboration and AI-assisted workflows.',
    },
    columnLink: (c) => `Browse ${c}`,
    numbers: 'By the numbers',
    issueStat: (n) => n,
    statIssues: 'Issues published',
    statArticles: 'Curated articles',
    statSkills: 'Skills & tools',
    cadence: 'Weekly',
    cadenceLabel: 'Cadence',
    sources: 'Approved sources',
    sourcesIntro: 'Every article comes from a public source and is reviewed by our editors before publication. These are some of the sources we feature most:',
    sourceHead: ['No.', 'Source', 'Focus'],
    sourceRows: [
      ['Figma Blog', 'Design tools'],
      ['NN/g (Nielsen Norman)', 'Usability research'],
      ['UX Collective', 'Interaction insights'],
      ['Smashing Magazine', 'Front end & UX'],
      ['UISDC', 'China design scene'],
      ['Taobao Design / Alibaba UED', 'Big tech practice'],
      ['Apple Design', 'Platform guidelines'],
      ['Global fintech design blogs', 'Financial UX'],
    ],
    publishing: 'Publication',
    publishingRows: [
      ['Cadence', 'One issue every week'],
      ['Curation', 'Moyu Weekly editors'],
      ['Devices', 'Desktop · Mobile web'],
    ],
    feedback: 'Suggestions & feedback',
    feedbackIntro: 'Recommend a great design article, suggest a new source, or report a broken link or an off-target summary:',
    feedbackLink: 'Go to search to share feedback or report a link',
    latest: (label) => `Read the latest issue (${label})`,
    explore: (n) => `Explore ${n} design skills`,
    copyright: 'Copyright & AI-assisted summaries',
    copyrightBody:
      'This site offers editorial curation and short AI-assisted summaries only. We do not own the copyright of the originals and never republish them in full. Use “Read original” to visit the author’s page. If you hold the rights and believe something was included improperly, please contact the Moyu Weekly editors.',
  },
  ja: {
    title: 'Moyu週刊について',
    intro:
      'Moyu週刊は、デザイナーとデザインの潮流に関心のある読者のための週刊誌です。UIデザイン、デザイン実践、AI最前線の公開記事を毎週厳選し、AI支援の紹介文と元記事へのリンクを添えて、限られた時間で「眺める → 見極める → 読み込む」を後押しします。',
    steps: (n) => [
      { title: '厳選記事を眺める', desc: '第一線のデザイン情報と実践事例を毎週ふるいにかけ、価値あるテーマに絞ります。' },
      { title: '見極める', desc: '150〜300字のAI支援要約と編集部の紹介文で、読み込む価値があるかをすぐに判断できます。' },
      { title: '手法を蓄える', desc: `ワンクリックで元記事へ。${n}のデザインスキルが実務への落とし込みを助けます。` },
    ],
    sections: '3つのカテゴリ',
    sectionsMeta: 'ビジュアルの細部、実装の知見、AIインタラクションの進化',
    columns: {
      ui_design: 'コンポーネント規約、デザイントークン、ビジュアル言語の磨き込み、マルチデバイスでの一貫した体験。',
      design_experience: '複雑な業務の再設計、ユーザーリサーチの洞察、レビューの仕組み、チーム協働の振り返り。',
      ai_frontier: '生成型インターフェース、エージェントの操作パターン、人とAIの協働の境界、AI支援のデザインフロー。',
    },
    columnLink: (c) => `${c}の記事を見る`,
    numbers: '数字で見る',
    issueStat: (n) => `${n}号`,
    statIssues: '発行済み',
    statArticles: '厳選記事',
    statSkills: 'スキルとツール',
    cadence: '週1回',
    cadenceLabel: '発行ペース',
    sources: '掲載元リスト',
    sourcesIntro: '掲載記事はすべてウェブ上の公開媒体から選び、編集部の確認を経て公開しています。よく取り上げる主な掲載元は次のとおりです。',
    sourceHead: ['番号', '掲載元', '主なテーマ'],
    sourceRows: [
      ['Figma Blog', 'デザインツール'],
      ['NN/g（ニールセン・ノーマン）', 'ユーザビリティ研究'],
      ['UX Collective', 'インタラクションの洞察'],
      ['Smashing Magazine', 'フロントエンドとUX'],
      ['UISDC（优设网）', '中国のデザイン最前線'],
      ['タオバオデザイン / アリババUED', '大手企業の実践'],
      ['Apple Design', 'プラットフォーム規約'],
      ['海外金融機関のデザインブログ', '金融UX'],
    ],
    publishing: '発行情報',
    publishingRows: [
      ['発行ペース', '毎週1号を発行'],
      ['キュレーション', 'Moyu週刊編集部'],
      ['対応環境', 'PC · モバイルWeb'],
    ],
    feedback: 'ご意見・フィードバック',
    feedbackIntro: 'おすすめのデザイン記事、掲載元の追加、リンク切れや要約の誤りのご報告をお待ちしています。',
    feedbackLink: 'サイト内検索からご意見やリンクの問題を報告',
    latest: (label) => `最新号を読む（${label}）`,
    explore: (n) => `${n}のデザインスキルを探す`,
    copyright: '著作権とAI支援要約について',
    copyrightBody:
      '本サイトは編集部によるキュレーションとAI支援の要約（150〜300字）のみを提供します。元記事の著作権は保有せず、全文転載も行いません。全文は「元記事を読む」から著者のページをご覧ください。権利者の方で掲載に問題があるとお考えの場合は、Moyu週刊編集部までご連絡ください。',
  },
};
