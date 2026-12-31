/**
 * 首页 Banner 模板的解析与校验。
 * 前台、后台、API、静态导出和发布门禁共用这一份实现，因此保持无依赖的 ESM。
 */

export const BANNER_TEMPLATES = ['regular', 'special-2027', 'topic-ai', 'topic-system'];
/** 规格书里的写法，统一归一为上面的规范值。 */
const BANNER_TEMPLATE_ALIASES = new Map([
  ['special', 'special-2027'],
  ['topic_ai', 'topic-ai'],
  ['topic_system', 'topic-system'],
]);
export const BANNER_MOTIFS = ['regular_wave_grid', 'annual_timeline_2027', 'ai_node_graph', 'system_token_ruler'];
export const BANNER_LOGOS = ['octopus_white', 'octopus_cobalt', 'octopus_ink'];
export const BANNER_HIGHLIGHT_PATHS = ['default', 'lower', 'upper'];
export const BANNER_DEFAULT_SWATCHES = ['#14171F', '#1A47B8', '#3276F9', '#FAF9F6'];
export const BANNER_DEFAULT_RULER = ['4 · 8 · 16', '24 · 48px'];
export const BANNER_TIMELINE_MIN = 2;
export const BANNER_TIMELINE_MAX = 12;
export const BANNER_CARD_ITEM_LIMIT = 6;

export const BANNER_TEMPLATE_META = {
  regular: {
    label: '常规期',
    motif: 'regular_wave_grid',
    logos: ['octopus_white'],
    fields: ['year', 'header_label', 'secondary_label', 'title', 'subtitle'],
  },
  'special-2027': {
    label: '跨年特刊 / 年度回顾',
    motif: 'annual_timeline_2027',
    logos: ['octopus_white'],
    fields: ['year', 'previous_year', 'stamp_text', 'header_label', 'secondary_label', 'title', 'subtitle'],
  },
  'topic-ai': {
    label: 'AI 前沿专题',
    motif: 'ai_node_graph',
    logos: ['octopus_white'],
    fields: ['year', 'stamp_text', 'header_label', 'secondary_label'],
  },
  'topic-system': {
    label: '设计系统 / 体验方法专题',
    motif: 'system_token_ruler',
    logos: ['octopus_cobalt', 'octopus_ink'],
    fields: ['stamp_text', 'header_label', 'secondary_label'],
  },
};

const MOTIF_FIELDS = {
  regular_wave_grid: [],
  annual_timeline_2027: ['timeline'],
  ai_node_graph: ['highlight_path'],
  system_token_ruler: ['swatches', 'ruler_labels'],
};
const COMMON_FIELDS = ['motif', 'logo', 'card', 'alt'];
const TEXT_FIELDS = ['stamp_text', 'header_label', 'secondary_label', 'title', 'subtitle', 'alt'];
const CONFIG_FIELDS = [
  'year',
  'previous_year',
  ...TEXT_FIELDS,
  'motif',
  'logo',
  'timeline',
  'highlight_path',
  'swatches',
  'ruler_labels',
  'card',
];
const CARD_FIELDS = ['kicker', 'title', 'items'];

// 与发布门禁禁用的旧暖橙色一致，用数值保存。
const BANNED_SWATCHES = new Set([16754223, 15045930, 9064712, 16774890, 16765847]);

const DEFAULT_TICKS = 6;

const CHAPTER_NUMERALS = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '拾'];
const NUMERAL_PREFIX = /^[壹贰叁肆伍陆柒捌玖拾]\s*·\s*/;
const INDEX_ITEM = /^([壹贰叁肆伍陆柒捌玖拾])(?:\s*·\s*|\s+)(.+)$/;

const isRecord = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const isBlank = (value) => value === undefined || value === null || value === '';
const pad2 = (value) => String(value).padStart(2, '0');

/** 规范值或兼容写法 → 规范值；无法识别时返回 undefined。 */
export function normalizeBannerTemplate(value) {
  return BANNER_TEMPLATES.includes(value) ? value : BANNER_TEMPLATE_ALIASES.get(value);
}

/** 合法枚举优先；否则旧特刊沿用 special，其余为 regular。 */
export function resolveBannerTemplate(issue) {
  return normalizeBannerTemplate(issue?.banner_template) ?? (issue?.is_special === true ? 'special-2027' : 'regular');
}

export function bannerFieldsFor(template, motif) {
  const meta = BANNER_TEMPLATE_META[template];
  return [...meta.fields, ...COMMON_FIELDS, ...MOTIF_FIELDS[motif ?? meta.motif]];
}

function parseYear(value) {
  const year = typeof value === 'string' && /^\d{4}$/.test(value.trim()) ? Number(value) : value;
  return Number.isInteger(year) && year >= 2000 && year <= 2199 ? year : undefined;
}

function publishYear(issue) {
  return parseYear(String(issue?.publish_date ?? '').slice(0, 4)) ?? 2026;
}

/** 特刊板块目录，顺序与详情页一致。未带序号的标题按顺序补齐。 */
export function resolveSpecialChapters(issue) {
  const raw = [];
  if (issue?.editorial_retrospective?.title) {
    raw.push({ anchor: 'chapter-review', kind: 'review', title: issue.editorial_retrospective.title });
  }
  for (const section of issue?.special_sections ?? []) {
    if (section?.title) raw.push({ anchor: `chapter-${section.id}`, kind: 'section', title: section.title });
  }
  if (issue?.editorial_notes?.title) {
    raw.push({ anchor: 'chapter-notes', kind: 'notes', title: issue.editorial_notes.title });
  }
  return raw.map((chapter, index) => {
    const title = chapter.title.trim();
    const numeral = CHAPTER_NUMERALS[index];
    return {
      ...chapter,
      label: NUMERAL_PREFIX.test(title) || !numeral ? title : `${numeral} · ${title}`,
    };
  });
}

/** 特刊导览项「壹 回看 2026 · 6 期主线复盘」拆成序号、章名和说明。 */
export function parseIndexItem(item) {
  const match = INDEX_ITEM.exec(item);
  const rest = match ? match[2] : item;
  const at = rest.indexOf(' · ');
  return {
    numeral: match ? match[1] : '',
    name: at < 0 ? rest : rest.slice(0, at).trim(),
    note: at < 0 ? '' : rest.slice(at + 3).trim(),
  };
}

/* ---------- 文本宽度估算（设计单位 px） ---------- */

const isWide = (char) => /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]/.test(char);

function monoWidth(text, size, spacing = 0) {
  let width = 0;
  for (const char of text) width += size * ((isWide(char) ? 1 : 0.6) + spacing);
  return width;
}

function sansWidth(text, size, spacing = 0) {
  let width = 0;
  for (const char of text) {
    let em = 0.62;
    if (isWide(char) || '「」『』，。：；！？、'.includes(char)) em = 1;
    else if (char === ' ') em = 0.3;
    else if (char === '·') em = 1;
    else if (/[A-Z0-9]/.test(char)) em = 0.7;
    width += size * (em + spacing);
  }
  return width;
}

/** 目录放不进一行时，白卡改用两列排布。 */
export function cardItemsFitOneRow(items) {
  return items.reduce((sum, item) => sum + sansWidth(item, 11), 0) + Math.max(items.length - 1, 0) * 14 <= 412;
}

const HEADER_METRICS = {
  regular: { pc: [11, 0.06], mob: [10, 0.05], second: [11, 0.04], pad: 0 },
  'special-2027': { pc: [10, 0.08], mob: [10, 0.08], second: [10, 0.04], pad: 7 },
  'topic-ai': { pc: [10, 0.06], mob: [10, 0.04], second: [10, 0.04], pad: 9 },
  'topic-system': { pc: [10, 0.06], mob: [10, 0.04], second: [10, 0.04], pad: 8 },
};

function checkFit(banner, errors) {
  const { template, stamp, header, mobileHeader, secondary, mobileSecondary, title, subtitle, rulerLabels, motif, card } = banner;
  const m = HEADER_METRICS[template];
  const over = (label, width, limit) => {
    if (width > limit) errors.push(`${label}过长（约 ${Math.ceil(width)}px，上限 ${limit}px），请缩短`);
  };
  const stampPc = stamp ? sansWidth(stamp, 11) + m.pad * 2 + 8 : 0;
  const stampMob = stamp ? sansWidth(stamp, 10) + 12 + 6 : 0;
  const headPc = stampPc + monoWidth(header, ...m.pc);
  const headMob = stampMob + monoWidth(mobileHeader, ...m.mob);

  if (template === 'special-2027') {
    over('PC 顶部左右标签合计', headPc + 16 + monoWidth(secondary, ...m.second), 440);
    over('移动端顶部左右标签合计', headMob + 12 + monoWidth(mobileSecondary, ...m.second), 330);
    // 大号年份右侧是星芒，放不下时星芒会隐藏，但仍要避开章鱼外圈。
    over('PC 年份标题', sansWidth(title, 68, -0.03), 260);
    over('移动端年份标题', sansWidth(title, 56, -0.03), 180);
    over('副标题', monoWidth(subtitle, 10, 0.04), 210);
  } else {
    over('PC 顶部左右标签合计', headPc + 16 + monoWidth(secondary, ...m.second), 440);
    over('移动端顶部标签', headMob, 330);
  }
  if (template === 'regular') {
    over('大号期数', sansWidth(title, 42), 110);
    over('副标题', monoWidth(subtitle, 10, 0.06), 230);
  }
  if (motif === 'system_token_ruler' && template === 'topic-system') {
    over('标尺文字 1', monoWidth(rulerLabels[0], 10, 0.04), 80);
    over('标尺文字 2', monoWidth(rulerLabels[1], 10), 78);
  }
  if (card && template === 'special-2027') {
    over('白卡眉标与篇数合计', sansWidth(card.kicker, 10.5, 0.02) + 12 + sansWidth(card.count, 10), 412);
    for (const item of card.items) {
      const { numeral, name, note } = parseIndexItem(item);
      const width = (numeral ? 18 : 0) + sansWidth(name, 11.5) + (note ? 6 + sansWidth(`· ${note}`, 10) : 0);
      over(`白卡导览「${item}」`, width, 200);
    }
  } else if (card) {
    over('白卡眉标', sansWidth(card.kicker, 10, 0.06), 412);
    over('白卡主句', sansWidth(card.title, 15), 412);
    if (!cardItemsFitOneRow(card.items)) {
      for (const item of card.items) over(`白卡目录「${item}」`, sansWidth(item, 11), 198);
    }
  }
}

/* ---------- 配置校验 ---------- */

function readText(value, name, errors, max = 80) {
  if (isBlank(value)) return undefined;
  if (typeof value !== 'string') {
    errors.push(`${name} 必须是文本`);
    return undefined;
  }
  const text = value.trim();
  if (!text) return undefined;
  if (/[\r\n\t]/.test(text)) {
    errors.push(`${name} 只能是单行文本`);
    return undefined;
  }
  if ([...text].some((char) => char.codePointAt(0) >= 0x2196 && char.codePointAt(0) <= 0x2199)) {
    errors.push(`${name} 不能包含斜向箭头`);
    return undefined;
  }
  if (/[<>]/.test(text)) {
    errors.push(`${name} 只能是纯文本，不能包含 < 或 >`);
    return undefined;
  }
  if (text.length > max) {
    errors.push(`${name} 过长（最多 ${max} 个字符）`);
    return undefined;
  }
  return text;
}

function readEnum(value, allowed, name, errors) {
  if (isBlank(value)) return undefined;
  if (allowed.includes(value)) return value;
  errors.push(`${name} 取值无效，可选：${allowed.join(' / ')}`);
  return undefined;
}

function readTimeline(value, errors) {
  if (!Array.isArray(value) || value.length < BANNER_TIMELINE_MIN || value.length > BANNER_TIMELINE_MAX) {
    errors.push(`游标刻度需为 ${BANNER_TIMELINE_MIN}–${BANNER_TIMELINE_MAX} 个`);
    return undefined;
  }
  const points = [];
  for (const [index, point] of value.entries()) {
    const label = isRecord(point) ? readText(point.label, `刻度 ${index + 1} 标签`, errors, 12) : undefined;
    const v = isRecord(point) ? point.value : undefined;
    if (!label) {
      errors.push(`刻度 ${index + 1} 需填写标签`);
      return undefined;
    }
    // value 是旧折线的高度，刻度不再使用，只校验后忽略。
    if (!isBlank(v) && (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 100)) {
      errors.push(`刻度 ${index + 1} 的数值需在 0–100 之间`);
      return undefined;
    }
    points.push({ label });
  }
  return points;
}

function readSwatches(value, errors) {
  if (!Array.isArray(value) || value.length !== 4) {
    errors.push('色票需固定为 4 个色值');
    return undefined;
  }
  const swatches = [];
  for (const item of value) {
    const hex = typeof item === 'string' ? item.trim().toUpperCase() : '';
    if (!/^#[0-9A-F]{6}$/.test(hex)) {
      errors.push('色票需使用 #RRGGBB 格式');
      return undefined;
    }
    if (BANNED_SWATCHES.has(parseInt(hex.slice(1), 16))) {
      errors.push('色票不能使用已停用的暖橙色');
      return undefined;
    }
    swatches.push(hex);
  }
  return swatches;
}

function readRuler(value, errors) {
  if (!Array.isArray(value) || value.length !== 2) {
    errors.push('标尺文字需为 2 项');
    return undefined;
  }
  const labels = value.map((item, index) => readText(item, `标尺文字 ${index + 1}`, errors));
  if (labels.some((label) => !label)) {
    if (value.some(isBlank)) errors.push('标尺文字 2 项都需填写');
    return undefined;
  }
  return labels;
}

function readCard(value, errors) {
  if (!isRecord(value)) {
    errors.push('card 必须是对象');
    return undefined;
  }
  for (const key of Object.keys(value)) {
    if (!CARD_FIELDS.includes(key)) errors.push(`card 不支持字段 ${key}`);
  }
  const card = {};
  const kicker = readText(value.kicker, '白卡眉标', errors);
  const title = readText(value.title, '白卡主句', errors);
  if (kicker) card.kicker = kicker;
  if (title) card.title = title;
  if (!isBlank(value.items)) {
    if (!Array.isArray(value.items)) {
      errors.push('白卡目录必须是列表');
    } else if (value.items.length > BANNER_CARD_ITEM_LIMIT) {
      errors.push(`白卡目录最多 ${BANNER_CARD_ITEM_LIMIT} 项`);
    } else {
      const items = value.items.map((item, index) => readText(item, `白卡目录 ${index + 1}`, errors, 40)).filter(Boolean);
      if (items.length) card.items = items;
    }
  }
  return Object.keys(card).length ? card : undefined;
}

function readConfig(input, template, issue, errors, warnings) {
  if (isBlank(input)) return undefined;
  if (!isRecord(input)) {
    errors.push('banner_config 必须是对象');
    return undefined;
  }
  for (const key of Object.keys(input)) {
    if (!CONFIG_FIELDS.includes(key)) errors.push(`banner_config 不支持字段 ${key}`);
  }
  const meta = BANNER_TEMPLATE_META[template];
  const motif = readEnum(input.motif, BANNER_MOTIFS, 'motif', errors);
  const allowed = bannerFieldsFor(template, motif);
  const has = (key) => {
    if (isBlank(input[key])) return false;
    if (allowed.includes(key)) return true;
    warnings.push(`「${meta.label}」模板不使用 ${key}，已忽略`);
    return false;
  };

  const config = {};
  const put = (key, value) => {
    if (value !== undefined) config[key] = value;
  };
  for (const key of ['year', 'previous_year']) {
    if (!has(key)) continue;
    const year = parseYear(input[key]);
    if (year === undefined) errors.push(`${key} 需为 2000–2199 的四位年份`);
    put(key, year);
  }
  if (config.previous_year !== undefined && config.previous_year > (config.year ?? publishYear(issue))) {
    errors.push('起始年份不能晚于目标年份');
    delete config.previous_year;
  }
  for (const key of TEXT_FIELDS) {
    if (has(key)) put(key, readText(input[key], key, errors, key === 'alt' ? 120 : 80));
  }
  put('motif', motif);
  if (has('logo')) {
    const logo = readEnum(input.logo, BANNER_LOGOS, 'logo', errors);
    if (logo && !meta.logos.includes(logo)) {
      errors.push(`「${meta.label}」模板的底色只适合 ${meta.logos.join(' / ')}`);
    } else {
      put('logo', logo);
    }
  }
  if (has('timeline')) put('timeline', readTimeline(input.timeline, errors));
  if (has('highlight_path')) {
    put('highlight_path', readEnum(input.highlight_path, BANNER_HIGHLIGHT_PATHS, 'highlight_path', errors));
  }
  if (has('swatches')) put('swatches', readSwatches(input.swatches, errors));
  if (has('ruler_labels')) put('ruler_labels', readRuler(input.ruler_labels, errors));
  if (has('card')) {
    const card = readCard(input.card, errors);
    const chapters = resolveSpecialChapters(issue).map((chapter) => chapter.label);
    const special = template === 'special-2027';
    if (special && card?.title) {
      warnings.push('特刊白卡只显示章节导览，已忽略 card.title');
      delete card.title;
    }
    if (special && card?.items && chapters.length) {
      const aligned =
        card.items.length === chapters.length &&
        card.items.every((item, index) => parseIndexItem(item).numeral === parseIndexItem(chapters[index]).numeral);
      if (!aligned) {
        errors.push(`白卡导览需按顺序对应 ${chapters.length} 个特刊板块，并以序号开头：${chapters.join(' / ')}`);
        delete card.items;
      }
    } else if (card?.items && chapters.length && card.items.join('\n') !== chapters.join('\n')) {
      errors.push(`白卡目录需与特刊板块一致：${chapters.join(' / ')}`);
      delete card.items;
    }
    if (card && Object.keys(card).length) put('card', card);
  }
  return Object.keys(config).length ? config : undefined;
}

/* ---------- 解析 ---------- */

function ticksFor(count) {
  return Array.from({ length: count }, (_, index) => ({ label: pad2(index + 1) }));
}

function compose(issue, template, config = {}) {
  const meta = BANNER_TEMPLATE_META[template];
  const number = pad2(issue?.issue_number ?? 0);
  const year = config.year ?? publishYear(issue);
  const previousYear = config.previous_year ?? year - 1;
  const reviewed = issue?.editorial_retrospective?.issues?.length ?? 0;
  const motif = config.motif ?? meta.motif;

  const timeline =
    config.timeline ?? ticksFor(reviewed >= BANNER_TIMELINE_MIN ? Math.min(reviewed, BANNER_TIMELINE_MAX) : DEFAULT_TICKS);
  const range = `${timeline[0].label}–${timeline[timeline.length - 1].label} → SP`;

  let defaults;
  switch (template) {
    case 'regular':
      defaults = {
        stamp: '',
        header: `PLATE ${number} / COBALT BLUE`,
        secondary: `RISO PRINT · ED. ${year}`,
        title: number,
        subtitle: 'FIG.01 · REGULAR ISSUE',
        alt: `摸鱼周刊第 ${issue?.issue_number ?? ''} 期封面`,
        kicker: `本期阅读主线 · ISSUE NO.${number}`,
      };
      break;
    case 'special-2027':
      defaults = {
        stamp: '特刊',
        header: `SPECIAL ED. · ${year}`,
        secondary: `RISO EDITION · ${range}`,
        title: String(year),
        subtitle: reviewed > 0 ? `ANNUAL REVIEW · ${reviewed} ISSUES` : 'ANNUAL REVIEW',
        alt: `摸鱼周刊 ${year} 特刊封面`,
        kicker: '特刊阅读主线 · SPECIAL EDITION INDEX',
      };
      break;
    case 'topic-ai':
      defaults = {
        stamp: 'AI 专题',
        header: 'TOPIC / AI FRONTIER',
        secondary: `AGENTIC UI · ${year}`,
        title: '',
        subtitle: '',
        alt: `摸鱼周刊第 ${issue?.issue_number ?? ''} 期 AI 前沿专题封面`,
        kicker: `本期阅读主线 · ISSUE NO.${number}`,
      };
      break;
    case 'topic-system':
      defaults = {
        stamp: '专题期',
        header: 'TOPIC / DESIGN SYSTEM',
        secondary: 'TOKEN · SCALE · 0PX',
        title: '',
        subtitle: '',
        alt: `摸鱼周刊第 ${issue?.issue_number ?? ''} 期设计系统专题封面`,
        kicker: `本期阅读主线 · ISSUE NO.${number}`,
      };
      break;
    default:
      throw new Error(`未知 Banner 模板 ${template}`);
  }

  const header = config.header_label ?? defaults.header;
  const mobileHeader =
    template === 'regular' ? `${header.split(' / ')[0].trim()} · RISO ED. ${year}` : header;
  const chapters = resolveSpecialChapters(issue);
  const secondary = config.secondary_label ?? defaults.secondary;
  const special = template === 'special-2027';
  // 移动端右上只保留「·」之后的部分，例如「01–06 → SP」。
  const mobileSecondary = special ? secondary.split(' · ').slice(1).join(' · ') : '';
  const items = config.card?.items ?? chapters.map((chapter) => chapter.label);
  const articles = issue?.article_count ?? issue?.article_ids?.length ?? 0;
  const count = [articles > 0 ? `${articles} 篇精读` : '', items.length ? `${items.length} 章` : '']
    .filter(Boolean)
    .join(' · ');

  return {
    template,
    year,
    previousYear,
    stamp: config.stamp_text ?? defaults.stamp,
    header,
    mobileHeader,
    secondary,
    mobileSecondary,
    title: config.title ?? defaults.title,
    subtitle: config.subtitle ?? defaults.subtitle,
    motif,
    logo: config.logo ?? meta.logos[0],
    timeline,
    highlightPath: config.highlight_path ?? 'default',
    swatches: config.swatches ?? BANNER_DEFAULT_SWATCHES,
    rulerLabels: config.ruler_labels ?? BANNER_DEFAULT_RULER,
    card: config.card
      ? {
          kicker: config.card.kicker ?? defaults.kicker,
          title: config.card.title ?? '',
          items,
          count,
        }
      : null,
    alt: config.alt ?? defaults.alt,
  };
}

/** 保存、发布和构建时使用：有 errors 即拒绝写入。 */
export function validateBanner(issue) {
  const errors = [];
  const warnings = [];
  const raw = issue?.banner_template;
  let template;
  if (!isBlank(raw)) {
    template = normalizeBannerTemplate(raw);
    if (!template) errors.push(`banner_template 取值无效，可选：${BANNER_TEMPLATES.join(' / ')}`);
  }
  const resolved = resolveBannerTemplate(issue);
  const config = readConfig(issue?.banner_config, resolved, issue, errors, warnings);
  if (config) checkFit(compose(issue, resolved, config), errors);
  return { template, config, errors, warnings };
}

/** 运行时使用：无效取值回退到默认值，保证首页始终能渲染。 */
export function resolveBanner(issue) {
  const template = resolveBannerTemplate(issue);
  return compose(issue, template, readConfig(issue?.banner_config, template, issue, [], []));
}

/** 公开 API 与静态导出统一输出解析后的模板。 */
export function withPublicBanner(issue) {
  const { banner_template: _template, banner_config: rawConfig, ...rest } = issue;
  const template = resolveBannerTemplate(issue);
  const config = readConfig(rawConfig, template, issue, [], []);
  return config ? { ...rest, banner_template: template, banner_config: config } : { ...rest, banner_template: template };
}
