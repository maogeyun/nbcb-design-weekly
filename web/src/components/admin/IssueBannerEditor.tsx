'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { Alert, App, Button, Collapse, Input, InputNumber, Segmented, Select, Space, Switch, Typography } from 'antd';
import type {
  BannerConfig,
  BannerHighlightPath,
  BannerLogo,
  BannerMotif,
  BannerTemplate,
  BannerTimelinePoint,
  WeeklyIssue,
} from '@/types';
import {
  BANNER_HIGHLIGHT_PATHS,
  BANNER_MOTIFS,
  BANNER_TEMPLATES,
  BANNER_TEMPLATE_META,
  BANNER_TIMELINE_MAX,
  BANNER_TIMELINE_MIN,
  bannerFieldsFor,
  normalizeBannerTemplate,
  resolveBanner,
  resolveBannerTemplate,
  resolveSpecialChapters,
  validateBanner,
  type BannerField,
} from '@/lib/banner-core.mjs';
import { BannerSummaryCard } from '@/components/v3/banner/BannerCard';
import type { BannerLayout } from '@/components/v3/banner/BannerMotifs';
import { IssueBanner } from '@/components/v3/banner/IssueBanner';

const { Text } = Typography;

const AUTO = 'auto';
type TemplateChoice = BannerTemplate | typeof AUTO;
type TextField = 'stamp_text' | 'header_label' | 'secondary_label' | 'title' | 'subtitle' | 'alt';

const MOTIF_LABELS: Record<BannerMotif, string> = {
  regular_wave_grid: '双弧线与基准点',
  annual_timeline_2027: '游标刻度',
  ai_node_graph: 'AI 节点矩阵',
  system_token_ruler: '色票与模数标尺',
};
const LOGO_LABELS: Record<BannerLogo, string> = {
  octopus_white: '白色章鱼',
  octopus_cobalt: '钴蓝章鱼',
  octopus_ink: '墨黑章鱼',
};
const PATH_LABELS: Record<BannerHighlightPath, string> = {
  default: '默认路径（中路）',
  lower: '下路',
  upper: '上路',
};
const FIELD_LABELS: Record<BannerField, string> = {
  year: '目标年份',
  previous_year: '回顾年份（详情页显示）',
  stamp_text: '印章文字',
  header_label: '顶部标签',
  secondary_label: '右上标签（仅 PC）',
  title: '主标题',
  subtitle: '副标题（仅 PC）',
  motif: '主题图形',
  logo: '品牌标识',
  timeline: '游标刻度',
  highlight_path: '高亮路径',
  swatches: '色票',
  ruler_labels: '标尺文字',
  card: '白卡摘要',
  alt: '替代描述',
};

const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 } as const;

function Field({ label, select, children }: { label: string; select?: boolean; children: ReactNode }) {
  // 下拉框自带 aria-label，外层 label 会干扰点击。
  const Tag = select ? 'div' : 'label';
  return (
    <Tag style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
      <Text type="secondary">{label}</Text>
      {children}
    </Tag>
  );
}

const formatTimeline = (points?: BannerTimelinePoint[]) => (points ? points.map((point) => point.label).join(', ') : '');

function parseTimeline(text: string): BannerTimelinePoint[] | undefined {
  const parts = text.split(/[,，\n]/).map((part) => part.trim()).filter(Boolean);
  return parts.length ? parts.map((label) => ({ label })) : undefined;
}

const splitItems = (text: string) => text.split('\n').map((item) => item.trim()).filter(Boolean);

export function IssueBannerEditor({
  issue,
  onSaved,
}: {
  issue: WeeklyIssue;
  onSaved: (saved: WeeklyIssue) => void;
}) {
  const { message } = App.useApp();
  const [choice, setChoice] = useState<TemplateChoice>(normalizeBannerTemplate(issue.banner_template) ?? AUTO);
  const [config, setConfig] = useState<BannerConfig>(issue.banner_config ?? {});
  const [timelineText, setTimelineText] = useState(formatTimeline(issue.banner_config?.timeline));
  const [itemsText, setItemsText] = useState((issue.banner_config?.card?.items ?? []).join('\n'));
  const [cardOn, setCardOn] = useState(Boolean(issue.banner_config?.card));
  const [layout, setLayout] = useState<BannerLayout>('pc');
  const [dropped, setDropped] = useState<string[]>([]);
  const [serverErrors, setServerErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const autoTemplate = resolveBannerTemplate({ is_special: issue.is_special });
  const template = choice === AUTO ? autoTemplate : choice;
  const meta = BANNER_TEMPLATE_META[template];
  const motif = config.motif ?? meta.motif;
  const fields = bannerFieldsFor(template, motif);
  const has = (field: BannerField) => fields.includes(field);
  const chapters = useMemo(() => resolveSpecialChapters(issue), [issue]);
  const special = template === 'special-2027';
  const chapterLabels = useMemo(() => chapters.map((chapter) => chapter.label), [chapters]);

  const payload = useMemo<BannerConfig>(() => {
    const next: BannerConfig = { ...config, timeline: parseTimeline(timelineText) };
    if (cardOn) {
      const typed = splitItems(itemsText);
      if (special) {
        next.card = { kicker: config.card?.kicker, items: typed.length ? typed : chapterLabels };
      } else {
        next.card = { ...config.card, items: chapterLabels.length ? chapterLabels : typed };
      }
    } else {
      delete next.card;
    }
    return next;
  }, [config, timelineText, itemsText, cardOn, chapterLabels, special]);

  const source = { ...issue, banner_template: choice === AUTO ? undefined : choice, banner_config: payload };
  const validation = validateBanner(source);
  const preview = resolveBanner(source);
  const defaults = resolveBanner({
    ...source,
    banner_config: {
      year: config.year,
      previous_year: config.previous_year,
      motif: config.motif,
      timeline: payload.timeline,
    },
  });
  const cardDefaults = resolveBanner({ ...source, banner_config: { year: config.year, card: { items: ['-'] } } }).card;
  const errors = [...new Set([...validation.errors, ...serverErrors])];
  if (cardOn && errors.length === 0) {
    if (special && !validation.config?.card?.items) errors.push('白卡导览至少填写一项');
    else if (!validation.config?.card) errors.push('白卡摘要至少填写一项');
  }

  const update = (patch: Partial<BannerConfig>) => {
    setServerErrors([]);
    setConfig((current) => ({ ...current, ...patch }));
  };

  const keepCompatible = (nextTemplate: BannerTemplate, next: BannerConfig) => {
    const allowed = bannerFieldsFor(nextTemplate, next.motif);
    const kept: BannerConfig = {};
    const lost: string[] = [];
    for (const key of Object.keys(next) as BannerField[]) {
      if (next[key] === undefined || next[key] === '') continue;
      const fits =
        allowed.includes(key) &&
        (key !== 'logo' || BANNER_TEMPLATE_META[nextTemplate].logos.includes(next.logo!));
      if (fits) Object.assign(kept, { [key]: next[key] });
      else lost.push(FIELD_LABELS[key]);
    }
    if (!allowed.includes('timeline') && timelineText.trim()) {
      lost.push(FIELD_LABELS.timeline);
      setTimelineText('');
    }
    setServerErrors([]);
    setDropped(lost);
    setConfig(kept);
  };

  const switchTemplate = (value: TemplateChoice) => {
    const nextTemplate = value === AUTO ? autoTemplate : value;
    setChoice(value);
    if (nextTemplate === template) return;
    // 文案和图形随模板走，只保留年份与白卡。
    const { year, previous_year, card } = config;
    const lost = (Object.keys(config) as BannerField[])
      .filter((key) => !['year', 'previous_year', 'card', 'timeline'].includes(key))
      .filter((key) => config[key] !== undefined && config[key] !== '')
      .map((key) => FIELD_LABELS[key]);
    const allowed = bannerFieldsFor(nextTemplate);
    const kept: BannerConfig = {};
    if (card) kept.card = card;
    if (year !== undefined) {
      if (allowed.includes('year')) kept.year = year;
      else lost.push(FIELD_LABELS.year);
    }
    if (previous_year !== undefined) {
      if (allowed.includes('previous_year')) kept.previous_year = previous_year;
      else lost.push(FIELD_LABELS.previous_year);
    }
    if (timelineText.trim()) lost.push(FIELD_LABELS.timeline);
    setTimelineText('');
    setServerErrors([]);
    setDropped(lost);
    setConfig(kept);
  };

  const reset = () => {
    setChoice(normalizeBannerTemplate(issue.banner_template) ?? AUTO);
    setConfig(issue.banner_config ?? {});
    setTimelineText(formatTimeline(issue.banner_config?.timeline));
    setItemsText((issue.banner_config?.card?.items ?? []).join('\n'));
    setCardOn(Boolean(issue.banner_config?.card));
    setDropped([]);
    setServerErrors([]);
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/issues/${issue.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          banner_template: choice === AUTO ? null : choice,
          banner_config: validation.config ?? null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerErrors(json.errors ?? [json.error ?? '保存失败']);
        return;
      }
      const saved = json.data as WeeklyIssue;
      setConfig(saved.banner_config ?? {});
      setTimelineText(formatTimeline(saved.banner_config?.timeline));
      setDropped([]);
      onSaved(saved);
      message.success('Banner 配置已保存');
    } catch {
      message.error('保存失败，请重试');
    } finally {
      setSaving(false);
    }
  };

  const textField = (field: TextField, placeholder: string, label = FIELD_LABELS[field]) =>
    has(field) ? (
      <Field label={label}>
        <Input
          value={config[field] ?? ''}
          placeholder={placeholder}
          maxLength={field === 'alt' ? 120 : 80}
          allowClear
          onChange={(event) => update({ [field]: event.target.value })}
        />
      </Field>
    ) : null;

  const swatches = config.swatches ?? preview.swatches;
  const ruler = config.ruler_labels ?? preview.rulerLabels;

  const body = (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Text type="secondary">只影响首页右侧 Banner 和特刊详情页刊头的外观，留空的字段使用模板默认值。</Text>
      <div style={grid}>
        <Field select label="Banner 模板">
          <Select<TemplateChoice>
            aria-label="Banner 模板"
            value={choice}
            onChange={switchTemplate}
            options={[
              { value: AUTO, label: `自动（${BANNER_TEMPLATE_META[autoTemplate].label}）` },
              ...BANNER_TEMPLATES.map((value) => ({ value, label: BANNER_TEMPLATE_META[value].label })),
            ]}
          />
        </Field>
        <Field select label={FIELD_LABELS.motif}>
          <Select<BannerMotif>
            aria-label={FIELD_LABELS.motif}
            value={motif}
            onChange={(value) => keepCompatible(template, { ...config, motif: value })}
            options={BANNER_MOTIFS.map((value) => ({ value, label: MOTIF_LABELS[value] }))}
          />
        </Field>
        <Field select label={FIELD_LABELS.logo}>
          <Select<BannerLogo>
            aria-label={FIELD_LABELS.logo}
            value={preview.logo}
            disabled={meta.logos.length < 2}
            onChange={(logo) => update({ logo })}
            options={meta.logos.map((value) => ({ value, label: LOGO_LABELS[value] }))}
          />
        </Field>
      </div>

      {dropped.length > 0 ? (
        <Alert
          type="info"
          showIcon
          closable={{ onClose: () => setDropped([]) }}
          title={`已改用新模板的默认样式，以下自定义项未保留：${dropped.join('、')}`}
        />
      ) : null}

      <div style={{ padding: 16, background: '#F4F3EF' }}>
        <Segmented<BannerLayout>
          value={layout}
          onChange={setLayout}
          options={[
            { value: 'pc', label: 'PC 480×360' },
            { value: 'mobile', label: '移动端 358×220' },
          ]}
          style={{ marginBottom: 12 }}
        />
        <div style={{ maxWidth: layout === 'pc' ? 480 : 358 }}>
          <IssueBanner banner={preview} layout={layout}>
            {preview.card ? (
              <BannerSummaryCard
                template={preview.template}
                card={preview.card}
                chapters={chapters}
                fallbackTitle="（使用本期封面标题）"
              />
            ) : null}
          </IssueBanner>
        </div>
      </div>

      <div style={grid}>
        {has('year') ? (
          <Field label={template === 'special-2027' ? '目标年份（跨年特刊请填写）' : FIELD_LABELS.year}>
            <InputNumber
              style={{ width: '100%' }}
              value={config.year ?? null}
              placeholder={issue.publish_date.slice(0, 4)}
              precision={0}
              onChange={(value) => update({ year: value ?? undefined })}
            />
          </Field>
        ) : null}
        {has('previous_year') ? (
          <Field label={FIELD_LABELS.previous_year}>
            <InputNumber
              style={{ width: '100%' }}
              value={config.previous_year ?? null}
              placeholder={String(defaults.year - 1)}
              precision={0}
              onChange={(value) => update({ previous_year: value ?? undefined })}
            />
          </Field>
        ) : null}
        {textField('stamp_text', defaults.stamp)}
        {textField('header_label', defaults.header)}
        {textField('secondary_label', defaults.secondary, special ? '右上标签（移动端显示「·」之后的部分）' : undefined)}
        {textField('title', defaults.title, template === 'regular' ? '大号期数' : '大号年份')}
        {textField('subtitle', defaults.subtitle, special ? '副标题（仅详情页）' : undefined)}
        {has('highlight_path') ? (
          <Field select label={FIELD_LABELS.highlight_path}>
            <Select<BannerHighlightPath>
              aria-label={FIELD_LABELS.highlight_path}
              value={preview.highlightPath}
              onChange={(highlight_path) => update({ highlight_path })}
              options={BANNER_HIGHLIGHT_PATHS.map((value) => ({ value, label: PATH_LABELS[value] }))}
            />
          </Field>
        ) : null}
        {has('ruler_labels') && template === 'topic-system'
          ? ruler.map((label, index) => (
              <Field key={index} label={`标尺文字 ${index + 1}（仅 PC）`}>
                <Input
                  value={label}
                  onChange={(event) => {
                    const next: [string, string] = [ruler[0], ruler[1]];
                    next[index] = event.target.value;
                    update({ ruler_labels: next });
                  }}
                />
              </Field>
            ))
          : null}
      </div>

      {has('timeline') ? (
        <Field label={`游标刻度（${BANNER_TIMELINE_MIN}–${BANNER_TIMELINE_MAX} 个标签，逗号分隔，末端固定为 SP）`}>
          <Input
            value={timelineText}
            placeholder="留空按回顾期数生成，例如 01, 02, 03"
            allowClear
            onChange={(event) => {
              setServerErrors([]);
              setTimelineText(event.target.value);
            }}
          />
        </Field>
      ) : null}

      {has('swatches') ? (
        <div>
          <Text type="secondary">色票（4 个 #RRGGBB）</Text>
          <Space wrap style={{ display: 'flex', marginTop: 4 }}>
            {swatches.map((color, index) => (
              <Input
                key={index}
                aria-label={`色票 ${index + 1}`}
                style={{ width: 130 }}
                maxLength={7}
                value={color}
                prefix={
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      border: '1px solid #C7C9CC',
                      background: /^#[0-9a-f]{6}$/i.test(color) ? color : 'transparent',
                    }}
                  />
                }
                onChange={(event) =>
                  update({ swatches: swatches.map((item, i) => (i === index ? event.target.value : item)) })
                }
              />
            ))}
          </Space>
        </div>
      ) : null}

      {textField('alt', defaults.alt, '替代描述（供读屏软件朗读）')}

      <Space>
        <Switch aria-label="使用白卡摘要" checked={cardOn} onChange={setCardOn} />
        <Text>使用白卡摘要</Text>
        <Text type="secondary">关闭时白卡显示本期阅读主线链接</Text>
      </Space>
      {cardOn ? (
        <>
          <div style={grid}>
            <Field label="白卡眉标">
              <Input
                value={config.card?.kicker ?? ''}
                placeholder={cardDefaults?.kicker}
                maxLength={80}
                onChange={(event) => update({ card: { ...config.card, kicker: event.target.value } })}
              />
            </Field>
            {special ? null : (
              <Field label="白卡主句">
                <Input
                  value={config.card?.title ?? ''}
                  placeholder="留空使用本期封面标题"
                  maxLength={80}
                  onChange={(event) => update({ card: { ...config.card, title: event.target.value } })}
                />
              </Field>
            )}
          </div>
          {special ? (
            <Field label="白卡导览（每行一项，格式「壹 章名 · 说明」，按顺序跳转到特刊板块）">
              <Input.TextArea
                rows={4}
                value={itemsText}
                placeholder={chapterLabels.join('\n')}
                onChange={(event) => {
                  setServerErrors([]);
                  setItemsText(event.target.value);
                }}
              />
            </Field>
          ) : chapters.length ? (
            <Text type="secondary">白卡目录跟随特刊板块：{chapters.map((chapter) => chapter.label).join(' / ')}</Text>
          ) : (
            <Field label="白卡目录（选填，每行一项）">
              <Input.TextArea rows={3} value={itemsText} onChange={(event) => setItemsText(event.target.value)} />
            </Field>
          )}
        </>
      ) : null}

      {errors.length > 0 ? <Alert type="error" showIcon title="Banner 配置需要修改" description={errors.join('；')} /> : null}

      <Space>
        <Button type="primary" loading={saving} disabled={errors.length > 0} onClick={save}>
          保存 Banner 配置
        </Button>
        <Button onClick={reset} disabled={saving}>
          撤销修改
        </Button>
      </Space>
    </Space>
  );

  return (
    <Collapse
      style={{ marginBottom: 24 }}
      items={[
        {
          key: 'banner',
          label: `首页 Banner · ${BANNER_TEMPLATE_META[resolveBannerTemplate(issue)].label}`,
          children: body,
        },
      ]}
    />
  );
}
