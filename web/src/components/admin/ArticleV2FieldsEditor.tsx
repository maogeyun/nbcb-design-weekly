'use client';

import { Button, Input, Select, Space, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import type { Article, ArticleKeyPoint, Skill } from '@/types';
import { KEY_POINT_LIMIT } from '@/lib/optional-fields';

const { Text } = Typography;
const { TextArea } = Input;

interface ArticleV2FieldsEditorProps {
  article: Article;
  skills: Skill[];
  onChange: (patch: Partial<Article>) => void;
}

export function ArticleV2FieldsEditor({
  article,
  skills,
  onChange,
}: ArticleV2FieldsEditorProps) {
  const keyPoints = article.key_points ?? [];

  const updateKeyPoint = (
    index: number,
    patch: Partial<ArticleKeyPoint>,
  ) => {
    const next = keyPoints.map((point, i) =>
      i === index ? { ...point, ...patch } : point,
    );
    onChange({ key_points: next });
  };

  return (
    <>
      <div>
        <Text type="secondary">适合关注标签</Text>
        <Select
          mode="tags"
          style={{ width: '100%', marginTop: 8 }}
          placeholder="输入后回车添加，保存时自动去空去重"
          value={article.focus_tags ?? []}
          onChange={(focus_tags) => onChange({ focus_tags })}
          tokenSeparators={[',']}
        />
      </div>

      <div>
        <Text type="secondary">核心要点卡（最多 {KEY_POINT_LIMIT} 条）</Text>
        <Space
          orientation="vertical"
          size="small"
          style={{ width: '100%', marginTop: 8 }}
        >
          {keyPoints.map((point, index) => (
            <Space
              key={`key-point-${index}`}
              orientation="vertical"
              size={4}
              style={{ width: '100%' }}
            >
              <Input
                value={point.title}
                placeholder={`要点 ${index + 1} 标题`}
                onChange={(e) =>
                  updateKeyPoint(index, { title: e.target.value })
                }
              />
              <TextArea
                rows={2}
                value={point.summary}
                placeholder="要点摘要"
                onChange={(e) =>
                  updateKeyPoint(index, { summary: e.target.value })
                }
              />
              <Button
                size="small"
                danger
                onClick={() =>
                  onChange({
                    key_points: keyPoints.filter((_, i) => i !== index),
                  })
                }
              >
                删除要点
              </Button>
            </Space>
          ))}
          {keyPoints.length < KEY_POINT_LIMIT && (
            <Button
              icon={<PlusOutlined />}
              onClick={() =>
                onChange({
                  key_points: [...keyPoints, { title: '', summary: '' }],
                })
              }
            >
              新增要点
            </Button>
          )}
        </Space>
      </div>

      <div>
        <Text type="secondary">关联 UED 技能</Text>
        <Select
          mode="multiple"
          showSearch
          optionFilterProp="label"
          style={{ width: '100%', marginTop: 8 }}
          placeholder="搜索并选择技能库中的技能"
          value={article.related_skill_ids ?? []}
          options={skills.map((skill) => ({
            value: skill.id,
            label: skill.name,
          }))}
          onChange={(related_skill_ids) => onChange({ related_skill_ids })}
        />
      </div>
    </>
  );
}
