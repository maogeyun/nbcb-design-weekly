'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Alert,
  Button,
  Checkbox,
  DatePicker,
  Drawer,
  Input,
  Popconfirm,
  Select,
  Space,
  Table,
  Typography,
  App,
} from 'antd';
import dayjs from 'dayjs';
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import type { Article, ArticleCategory, IssueDetail, ReadingTheme, Skill } from '@/types';
import { CATEGORY_LABELS } from '@/lib/constants';
import {
  FEATURED_ARTICLE_LIMIT,
  READING_THEME_LIMIT,
  sanitizeFeaturedArticleIds,
  sanitizeFocusTags,
  sanitizeKeyPoints,
  sanitizeReadingThemes,
  sanitizeRelatedSkillIds,
} from '@/lib/optional-fields';
import { CandidatePickerModal } from '@/components/admin/CandidatePickerModal';
import { ArticleAttachmentEditor } from '@/components/admin/ArticleAttachmentEditor';
import { ArticleV2FieldsEditor } from '@/components/admin/ArticleV2FieldsEditor';
import { IntroductionEditor } from '@/components/admin/IntroductionEditor';
import { IssueBannerEditor } from '@/components/admin/IssueBannerEditor';

const { Title, Text, Link: TextLink } = Typography;
const { TextArea } = Input;

function isValidArticleUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function AdminIssueEditPage() {
  const { message } = App.useApp();
  const params = useParams();
  const issueId = params.id as string;
  const [issue, setIssue] = useState<IssueDetail | null>(null);
  const [candidates, setCandidates] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [addingArticles, setAddingArticles] = useState(false);
  const [validation, setValidation] = useState<{
    ok: boolean;
    errors: string[];
    warnings: string[];
  } | null>(null);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [savingArticle, setSavingArticle] = useState(false);
  const [skills, setSkills] = useState<Skill[]>([]);

  const loadIssue = useCallback(async () => {
    const res = await fetch(`/api/admin/issues/${issueId}`);
    if (res.status === 401) {
      window.location.href = '/admin/login';
      return;
    }
    const json = await res.json();
    setIssue(json.data);
    setLoading(false);
  }, [issueId]);

  const loadCandidates = async () => {
    const res = await fetch('/api/admin/candidates');
    const json = await res.json();
    setCandidates(json.data ?? []);
  };

  const loadSkills = async () => {
    const res = await fetch('/api/admin/skills');
    if (res.status === 401) {
      window.location.href = '/admin/login';
      return;
    }
    const json = await res.json();
    setSkills(json.data ?? []);
  };

  useEffect(() => {
    loadIssue();
  }, [loadIssue]);

  const saveIssueMeta = async () => {
    if (!issue) return;
    const reading_themes = sanitizeReadingThemes(issue.reading_themes) ?? [];
    const featured_article_ids =
      sanitizeFeaturedArticleIds(
        issue.featured_article_ids,
        issue.articles.map((article) => article.id),
      ) ?? [];
    const res = await fetch(`/api/admin/issues/${issueId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: issue.title,
        publish_date: issue.publish_date,
        cover_summary: issue.cover_summary,
        reading_themes,
        featured_article_ids,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      message.error(json.error ?? '保存失败');
      return;
    }
    await loadIssue();
    message.success('周刊信息已保存');
  };

  const readingThemes = issue?.reading_themes ?? [];
  const featuredIds = issue?.featured_article_ids ?? [];

  const updateReadingTheme = (
    index: number,
    patch: Partial<ReadingTheme>,
  ) => {
    if (!issue) return;
    const next = readingThemes.map((theme, i) =>
      i === index ? { ...theme, ...patch } : theme,
    );
    setIssue({ ...issue, reading_themes: next });
  };

  const toggleFeaturedArticle = (articleId: string, checked: boolean) => {
    if (!issue) return;
    if (checked) {
      if (featuredIds.includes(articleId)) return;
      if (featuredIds.length >= FEATURED_ARTICLE_LIMIT) {
        message.warning(`最多选择 ${FEATURED_ARTICLE_LIMIT} 篇重点精读`);
        return;
      }
      setIssue({
        ...issue,
        featured_article_ids: [...featuredIds, articleId],
      });
      return;
    }
    setIssue({
      ...issue,
      featured_article_ids: featuredIds.filter((id) => id !== articleId),
    });
  };

  const moveFeaturedArticle = (index: number, direction: -1 | 1) => {
    if (!issue) return;
    const next = [...featuredIds];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setIssue({ ...issue, featured_article_ids: next });
  };

  const addArticle = async (articleId: string) => {
    setAddingArticles(true);
    try {
      const res = await fetch(`/api/admin/issues/${issueId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_article', articleId }),
      });
      const json = await res.json();
      if (!res.ok) {
        message.error(json.error ?? '添加失败');
        return;
      }
      setIssue(json.data);
      await loadCandidates();
      message.success('已加入周刊');
    } finally {
      setAddingArticles(false);
    }
  };

  const addArticles = async (articleIds: string[]) => {
    setAddingArticles(true);
    try {
      const res = await fetch(`/api/admin/issues/${issueId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_articles', articleIds }),
      });
      const json = await res.json();
      if (!res.ok) {
        message.error(json.error ?? '添加失败');
        return;
      }
      setIssue(json.data);
      await loadCandidates();

      const { added, failed } = json.result as {
        added: string[];
        failed: { id: string; error: string }[];
      };
      if (failed.length === 0) {
        message.success(`已加入 ${added.length} 篇`);
      } else {
        const failSummary = [...new Set(failed.map((f) => f.error))].join('；');
        message.warning(
          `成功 ${added.length} 篇，${failed.length} 篇失败：${failSummary}`,
        );
      }
    } finally {
      setAddingArticles(false);
    }
  };

  const removeArticle = async (articleId: string) => {
    const res = await fetch(`/api/admin/issues/${issueId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'remove_article', articleId }),
    });
    const json = await res.json();
    setIssue(json.data);
  };

  const moveArticle = async (index: number, direction: -1 | 1) => {
    if (!issue) return;
    const ids = issue.articles.map((a) => a.id);
    const target = index + direction;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    const res = await fetch(`/api/admin/issues/${issueId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reorder', articleIds: ids }),
    });
    const json = await res.json();
    setIssue(json.data);
  };

  const checkPublish = async () => {
    const res = await fetch(`/api/admin/issues/${issueId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'validate' }),
    });
    setValidation(await res.json());
  };

  const publish = async () => {
    const res = await fetch(`/api/admin/issues/${issueId}/publish`, {
      method: 'POST',
    });
    const json = await res.json();
    if (!res.ok) {
      setValidation(json);
      message.error(json.errors?.join('；') ?? '发布失败');
      return;
    }
    message.success('发布成功');
    window.location.href = '/admin/issues';
  };

  const saveArticle = async () => {
    if (!editingArticle) return;
    if (!editingArticle.title.trim()) {
      message.error('请输入文章标题');
      return;
    }
    const url = editingArticle.original_url.trim();
    if (url && !isValidArticleUrl(url)) {
      message.error('请输入有效的原文链接（http:// 或 https://）');
      return;
    }
    setSavingArticle(true);
    try {
      const res = await fetch(`/api/admin/articles/${editingArticle.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editingArticle.title.trim(),
          original_url: url,
          source_name: editingArticle.source_name.trim(),
          published_at: editingArticle.published_at.trim(),
          language: editingArticle.language,
          category: editingArticle.category,
          introduction: editingArticle.introduction,
          intro_reviewed: editingArticle.intro_reviewed,
          focus_tags: sanitizeFocusTags(editingArticle.focus_tags) ?? [],
          key_points: sanitizeKeyPoints(editingArticle.key_points) ?? [],
          related_skill_ids:
            sanitizeRelatedSkillIds(
              editingArticle.related_skill_ids,
              skills.map((skill) => skill.id),
            ) ?? [],
        }),
      });
      if (res.ok) {
        message.success('文章已保存');
        setEditingArticle(null);
        loadIssue();
      } else {
        const json = await res.json();
        message.error(json.error ?? '保存失败');
      }
    } finally {
      setSavingArticle(false);
    }
  };

  if (loading || !issue) {
    return <div style={{ padding: 24 }}>加载中…</div>;
  }

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: 24 }}>
      <Link href="/admin/issues">← 周刊列表</Link>
      <Title level={3} style={{ marginTop: 16 }}>
        组刊：第 {issue.issue_number} 期
      </Title>

      <Space orientation="vertical" style={{ width: '100%', marginBottom: 24 }}>
        <Input
          value={issue.title}
          onChange={(e) => setIssue({ ...issue, title: e.target.value })}
          placeholder="周刊标题"
        />
        <DatePicker
          style={{ width: '100%' }}
          value={issue.publish_date ? dayjs(issue.publish_date) : null}
          onChange={(_, dateString) =>
            setIssue({ ...issue, publish_date: dateString || '' })
          }
          format="YYYY-MM-DD"
          placeholder="发布日期"
        />
        <TextArea
          rows={2}
          value={issue.cover_summary}
          onChange={(e) =>
            setIssue({ ...issue, cover_summary: e.target.value })
          }
          placeholder="本期导语"
        />
        <div>
          <Text type="secondary">本期阅读主线（最多 {READING_THEME_LIMIT} 条）</Text>
          <Space
            orientation="vertical"
            size="small"
            style={{ width: '100%', marginTop: 8 }}
          >
            {readingThemes.map((theme, index) => (
              <Space
                key={`reading-theme-${index}`}
                orientation="vertical"
                size={4}
                style={{ width: '100%' }}
              >
                <Input
                  value={theme.title}
                  placeholder={`主线 ${index + 1} 标题`}
                  onChange={(e) =>
                    updateReadingTheme(index, { title: e.target.value })
                  }
                />
                <Input
                  value={theme.subtitle}
                  placeholder="主线副标题"
                  onChange={(e) =>
                    updateReadingTheme(index, { subtitle: e.target.value })
                  }
                />
                <Button
                  size="small"
                  danger
                  onClick={() =>
                    setIssue({
                      ...issue,
                      reading_themes: readingThemes.filter((_, i) => i !== index),
                    })
                  }
                >
                  删除主线
                </Button>
              </Space>
            ))}
            {readingThemes.length < READING_THEME_LIMIT && (
              <Button
                icon={<PlusOutlined />}
                onClick={() =>
                  setIssue({
                    ...issue,
                    reading_themes: [
                      ...readingThemes,
                      { title: '', subtitle: '' },
                    ],
                  })
                }
              >
                新增阅读主线
              </Button>
            )}
          </Space>
        </div>
        <div>
          <Text type="secondary">
            当期重点精读（最多 {FEATURED_ARTICLE_LIMIT} 篇，第 1 篇为首推）
          </Text>
          <Space
            orientation="vertical"
            size="small"
            style={{ width: '100%', marginTop: 8 }}
          >
            {issue.articles.map((article) => (
              <Checkbox
                key={article.id}
                checked={featuredIds.includes(article.id)}
                onChange={(e) =>
                  toggleFeaturedArticle(article.id, e.target.checked)
                }
              >
                {article.title}
              </Checkbox>
            ))}
            {featuredIds.length > 0 && (
              <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                {featuredIds.map((articleId, index) => {
                  const article = issue.articles.find((item) => item.id === articleId);
                  return (
                    <Space key={articleId}>
                      <Text>
                        {index === 0 ? '首推' : `第 ${index + 1} 篇`}：
                        {article?.title ?? articleId}
                      </Text>
                      <Button
                        size="small"
                        icon={<ArrowUpOutlined />}
                        disabled={index === 0}
                        onClick={() => moveFeaturedArticle(index, -1)}
                      />
                      <Button
                        size="small"
                        icon={<ArrowDownOutlined />}
                        disabled={index === featuredIds.length - 1}
                        onClick={() => moveFeaturedArticle(index, 1)}
                      />
                    </Space>
                  );
                })}
              </Space>
            )}
          </Space>
        </div>
        <Button onClick={saveIssueMeta}>保存周刊信息</Button>
      </Space>

      <IssueBannerEditor
        key={issue.id}
        issue={issue}
        onSaved={(saved) =>
          setIssue((current) =>
            current
              ? { ...current, banner_template: saved.banner_template, banner_config: saved.banner_config }
              : current,
          )
        }
      />

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
          width: '100%',
        }}
      >
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            loadCandidates();
            setPickerOpen(true);
          }}
        >
          从候选池添加
        </Button>
        <Space>
          <Button onClick={checkPublish}>检查发布门禁</Button>
          {issue.status === 'draft' && (
            <Button type="primary" onClick={publish}>
              发布周刊
            </Button>
          )}
        </Space>
      </div>

      {validation && !validation.ok && (
        <Alert
          type="error"
          showIcon
          message="发布门禁未通过"
          description={validation.errors.join('；')}
          style={{ marginBottom: 16 }}
        />
      )}
      {validation?.warnings && validation.warnings.length > 0 && (
        <Alert
          type="warning"
          showIcon
          message="警告"
          description={validation.warnings.join('；')}
          style={{ marginBottom: 16 }}
        />
      )}

      <Table
        dataSource={issue.articles}
        rowKey="id"
        pagination={false}
        columns={[
          {
            title: '排序',
            width: 80,
            render: (_, __, index) => (
              <Space>
                <Button
                  size="small"
                  icon={<ArrowUpOutlined />}
                  disabled={index === 0}
                  onClick={() => moveArticle(index, -1)}
                />
                <Button
                  size="small"
                  icon={<ArrowDownOutlined />}
                  disabled={index === issue.articles.length - 1}
                  onClick={() => moveArticle(index, 1)}
                />
              </Space>
            ),
          },
          { title: '标题', dataIndex: 'title', ellipsis: true },
          {
            title: '栏目',
            dataIndex: 'category',
            width: 100,
            render: (c: ArticleCategory) => CATEGORY_LABELS[c],
          },
          {
            title: '引言',
            width: 90,
            render: (_, r) => (r.intro_reviewed ? '已审核' : '待审核'),
          },
          {
            title: '操作',
            width: 160,
            render: (_, r) => (
              <Space>
                <Button
                  size="small"
                  onClick={() => {
                    void loadSkills();
                    setEditingArticle({ ...r });
                  }}
                >
                  编辑
                </Button>
                <Popconfirm
                  title="确定从本期周刊移除该文章？"
                  description="移除后文章仍保留在候选池"
                  okText="移除"
                  cancelText="取消"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => removeArticle(r.id)}
                >
                  <Button size="small" danger>
                    移除
                  </Button>
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />

      <CandidatePickerModal
        open={pickerOpen}
        candidates={candidates}
        currentCount={issue?.articles.length ?? 0}
        loading={addingArticles}
        onCancel={() => setPickerOpen(false)}
        onPick={addArticle}
        onPickMany={addArticles}
      />

      {editingArticle && (
        <Drawer
          title="编辑文章"
          size={520}
          open={Boolean(editingArticle)}
          onClose={() => setEditingArticle(null)}
          destroyOnHidden
          footer={
            <Space style={{ float: 'right' }}>
              <Button onClick={() => setEditingArticle(null)}>取消</Button>
              <Button type="primary" loading={savingArticle} onClick={saveArticle}>
                保存
              </Button>
            </Space>
          }
        >
          <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
            <div>
              <Text type="secondary">标题</Text>
              <Input
                style={{ marginTop: 8 }}
                value={editingArticle.title}
                placeholder="文章标题"
                onChange={(e) =>
                  setEditingArticle({
                    ...editingArticle,
                    title: e.target.value,
                  })
                }
              />
            </div>

            <div>
              <Text type="secondary">来源</Text>
              <Input
                style={{ marginTop: 8 }}
                value={editingArticle.source_name}
                placeholder="如：优设网、Figma Blog"
                onChange={(e) =>
                  setEditingArticle({
                    ...editingArticle,
                    source_name: e.target.value,
                  })
                }
              />
            </div>

            <div>
              <Text type="secondary">发布日期</Text>
              <DatePicker
                style={{ width: '100%', marginTop: 8 }}
                value={
                  editingArticle.published_at
                    ? dayjs(editingArticle.published_at)
                    : null
                }
                onChange={(_, dateString) =>
                  setEditingArticle({
                    ...editingArticle,
                    published_at: dateString || '',
                  })
                }
                format="YYYY-MM-DD"
                placeholder="发布日期"
              />
            </div>

            <div>
              <Text type="secondary">语言</Text>
              <Select
                style={{ width: '100%', marginTop: 8 }}
                value={editingArticle.language}
                options={[
                  { value: 'zh', label: '中文' },
                  { value: 'en', label: '英文' },
                ]}
                onChange={(v) =>
                  setEditingArticle({
                    ...editingArticle,
                    language: v as 'zh' | 'en',
                  })
                }
              />
            </div>

            <div>
              <Text type="secondary">原文链接</Text>
              <Input
                style={{ marginTop: 8 }}
                value={editingArticle.original_url}
                placeholder="选填，https://example.com/article"
                onChange={(e) =>
                  setEditingArticle({
                    ...editingArticle,
                    original_url: e.target.value,
                  })
                }
              />
              {isValidArticleUrl(editingArticle.original_url) && (
                <TextLink
                  href={editingArticle.original_url.trim()}
                  target="_blank"
                  style={{ fontSize: 12, marginTop: 4, display: 'inline-block' }}
                >
                  在新窗口打开
                </TextLink>
              )}
            </div>

            <div>
              <Text type="secondary">栏目</Text>
              <Select
                style={{ width: '100%', marginTop: 8 }}
                value={editingArticle.category}
                options={Object.entries(CATEGORY_LABELS).map(([k, v]) => ({
                  value: k,
                  label: v,
                }))}
                onChange={(v) =>
                  setEditingArticle({
                    ...editingArticle,
                    category: v as ArticleCategory,
                  })
                }
              />
            </div>

            <ArticleAttachmentEditor
              articleId={editingArticle.id}
              attachment={editingArticle.attachment}
              onUpdated={(attachment) =>
                setEditingArticle({
                  ...editingArticle,
                  attachment: attachment ?? undefined,
                })
              }
            />

            <IntroductionEditor
              value={editingArticle.introduction}
              onChange={(introduction) =>
                setEditingArticle({
                  ...editingArticle,
                  introduction,
                })
              }
            />

            <ArticleV2FieldsEditor
              article={editingArticle}
              skills={skills}
              onChange={(patch) =>
                setEditingArticle({
                  ...editingArticle,
                  ...patch,
                })
              }
            />

            <Checkbox
              checked={editingArticle.intro_reviewed}
              onChange={(e) =>
                setEditingArticle({
                  ...editingArticle,
                  intro_reviewed: e.target.checked,
                })
              }
            >
              引言已审核
            </Checkbox>
          </Space>
        </Drawer>
      )}
    </div>
  );
}
