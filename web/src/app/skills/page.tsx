'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Empty, Flex, Input, Skeleton, Tabs, Typography } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import type { Skill, SkillCategory } from '@/types';
import { SKILL_CATEGORY_LABELS, SKILL_CATEGORY_ORDER } from '@/lib/constants';
import {
  filterSkillsByCategory,
  filterSkillsByKeyword,
  parseSkillCategory,
} from '@/lib/skill-utils';
import { fetchSkillsList } from '@/lib/public-data-client';
import { SkillCard } from '@/components/SkillCard';
import { SkillDetailModal } from '@/components/SkillDetailModal';

const { Text } = Typography;

function SkillTabLabel({ name, count }: { name: string; count: number }) {
  return (
    <span>
      {name}
      <Text type="secondary" style={{ marginLeft: 6, fontSize: 13, fontWeight: 400 }}>
        {count}
      </Text>
    </span>
  );
}

function buildSkillsHref(
  category?: SkillCategory,
  skillId?: string | null,
  keyword?: string,
): string {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (skillId) params.set('skill', skillId);
  if (keyword?.trim()) params.set('q', keyword.trim());
  const query = params.toString();
  return query ? `/skills?${query}` : '/skills';
}

function SkillsPageHeader({ count }: { count?: number }) {
  return (
    <div>
      <h1 className="v2-page-title">设计技能库</h1>
      <p className="v2-page-desc">
        UED 团队常用设计思维与方法技能，按阶段分类浏览与下载
        {typeof count === 'number' ? ` · 已收录 ${count} 项` : ''}
      </p>
    </div>
  );
}

function SkillsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawCategory = searchParams.get('category');
  const category = parseSkillCategory(rawCategory);
  const keywordFromUrl = searchParams.get('q') ?? '';

  const rawSkill = searchParams.get('skill');
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [draftKeyword, setDraftKeyword] = useState(keywordFromUrl);
  const [isToolbarStuck, setIsToolbarStuck] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const isComposingRef = useRef(false);

  useEffect(() => {
    if (!isComposingRef.current) {
      setDraftKeyword(keywordFromUrl);
    }
  }, [keywordFromUrl]);

  const syncKeywordToUrl = (value: string) => {
    router.replace(buildSkillsHref(category, null, value));
  };

  const handleKeywordChange = (value: string) => {
    setDraftKeyword(value);
    if (!isComposingRef.current) {
      syncKeywordToUrl(value);
    }
  };

  const handleCompositionEnd = (
    e: React.CompositionEvent<HTMLInputElement>,
  ) => {
    isComposingRef.current = false;
    const value = e.currentTarget.value;
    setDraftKeyword(value);
    syncKeywordToUrl(value);
  };

  useEffect(() => {
    if (rawCategory && !category) {
      router.replace(buildSkillsHref(undefined, rawSkill, draftKeyword));
    }
  }, [rawCategory, category, router, rawSkill, draftKeyword]);

  useEffect(() => {
    fetchSkillsList()
      .then((data) => {
        setSkills(data ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    let frame = 0;

    const updateToolbarState = () => {
      const toolbar = toolbarRef.current;
      if (!toolbar) return;

      const shell = toolbar.closest('.pc-public-shell') ?? document.documentElement;
      const headerHeight = Number.parseFloat(
        getComputedStyle(shell).getPropertyValue('--app-header-height'),
      ) || 88;
      const isStuck = toolbar.getBoundingClientRect().top <= headerHeight + 0.5;
      setIsToolbarStuck(isStuck);
    };

    const requestUpdate = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(updateToolbarState);
    };

    requestUpdate();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', requestUpdate);
      window.removeEventListener('resize', requestUpdate);
    };
  }, []);

  const keywordFilteredSkills = useMemo(() => {
    if (!draftKeyword.trim()) return skills;
    return filterSkillsByKeyword(skills, draftKeyword);
  }, [skills, draftKeyword]);

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: keywordFilteredSkills.length,
    };
    for (const c of SKILL_CATEGORY_ORDER) {
      counts[c] = keywordFilteredSkills.filter((skill) => skill.category === c).length;
    }
    return counts;
  }, [keywordFilteredSkills]);

  const filtered = useMemo(
    () => filterSkillsByCategory(keywordFilteredSkills, category),
    [keywordFilteredSkills, category],
  );

  const selectedSkillId = useMemo(() => {
    if (loading || !rawSkill) return null;
    return filtered.some((s) => s.id === rawSkill) ? rawSkill : null;
  }, [loading, rawSkill, filtered]);

  useEffect(() => {
    if (loading || !rawSkill) return;
    if (!filtered.some((s) => s.id === rawSkill)) {
      router.replace(buildSkillsHref(category, null, draftKeyword));
    }
  }, [loading, rawSkill, filtered, category, draftKeyword, router]);

  const openSkillDetail = (skillId: string) => {
    router.replace(buildSkillsHref(category, skillId, draftKeyword));
  };

  const closeSkillDetail = () => {
    router.replace(buildSkillsHref(category, null, draftKeyword));
  };

  const tabItems = useMemo(
    () => [
      {
        key: 'all',
        label: <SkillTabLabel name="全部" count={tabCounts.all ?? 0} />,
      },
      ...SKILL_CATEGORY_ORDER.map((c) => ({
        key: c,
        label: (
          <SkillTabLabel
            name={SKILL_CATEGORY_LABELS[c]}
            count={tabCounts[c] ?? 0}
          />
        ),
      })),
    ],
    [tabCounts],
  );

  const activeKey = category ?? 'all';

  if (loading) {
    return (
      <div className="v2-page">
        <SkillsPageHeader />
        <Skeleton active paragraph={{ rows: 8 }} />
      </div>
    );
  }

  return (
    <div className="v2-page">
      <SkillsPageHeader count={skills.length} />

      <div
        ref={toolbarRef}
        className={
          isToolbarStuck
            ? 'skills-sticky-toolbar skills-sticky-toolbar--stuck'
            : 'skills-sticky-toolbar'
        }
      >
        <div className="skills-sticky-toolbar__inner">
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="搜索名称、简介、分类"
            value={draftKeyword}
            onChange={(e) => handleKeywordChange(e.target.value)}
            onCompositionStart={() => {
              isComposingRef.current = true;
            }}
            onCompositionEnd={handleCompositionEnd}
          />

          <Tabs
            className="skills-page-tabs"
            activeKey={activeKey}
            items={tabItems}
            onChange={(key) => {
              router.replace(
                buildSkillsHref(
                  key === 'all' ? undefined : (key as SkillCategory),
                  null,
                  draftKeyword,
                ),
              );
            }}
          />
        </div>
      </div>

      <div className="skills-page-content">
        {filtered.length === 0 ? (
          <Empty
            description={
              draftKeyword.trim()
                ? `未找到与「${draftKeyword.trim()}」相关的技能`
                : `暂无${category ? SKILL_CATEGORY_LABELS[category] : ''}技能`
            }
          />
        ) : (
          <div className="skill-grid">
            {filtered.map((skill) => (
              <SkillCard
                key={skill.id}
                skill={skill}
                onClick={() => openSkillDetail(skill.id)}
              />
            ))}
          </div>
        )}
      </div>

      <SkillDetailModal
        open={Boolean(selectedSkillId)}
        skillId={selectedSkillId}
        onClose={closeSkillDetail}
      />
    </div>
  );
}

export default function SkillsPage() {
  return (
    <Suspense
      fallback={
        <Flex vertical gap={16}>
          <SkillsPageHeader />
          <Skeleton active paragraph={{ rows: 8 }} />
        </Flex>
      }
    >
      <SkillsContent />
    </Suspense>
  );
}
