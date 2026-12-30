'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import type { Skill, SkillCategory } from '@/types';
import { SKILL_CATEGORY_LABELS, SKILL_CATEGORY_ORDER } from '@/lib/constants';
import {
  filterSkillsByCategory,
  filterSkillsByKeyword,
  getSkillDownload,
  parseSkillCategory,
} from '@/lib/skill-utils';
import { fetchSkillsList } from '@/lib/public-data-client';
import { pickFeaturedSkills } from '@/lib/v2-content';
import {
  getServerSearchSnapshot,
  getWindowSearchSnapshot,
  readWindowSearchParams,
  replaceWindowSearch,
  subscribeWindowSearch,
} from '@/lib/url-state';
import { downloadToastLabel, usePublicToast } from '@/components/v2/PublicToast';
import { IconSearch } from '@/components/v2/PublicIcons';
import { SKILL_APPLICABLE_ROLE, skillDownloadLabel } from '@/lib/skill-display';
import { pad2, skillCode } from '@/lib/v3-editorial';
import { IndexTab, type IndexTabTone } from '@/components/v3/IndexTab';
import { ArrowUpRight } from '@/components/v3/V3Arrows';

const FEATURED_TONES: IndexTabTone[] = ['blue', 'ink', 'wash'];

const PAGE_SIZE = 9;
const SKILLS_LIST_STATE_KEY = 'moyu-skills-list-state';

interface SkillsListState {
  visibleCount: number;
  scrollY: number;
  category?: string;
  q?: string;
}

function persistSkillsListState(state: SkillsListState) {
  try {
    sessionStorage.setItem(SKILLS_LIST_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota / private mode
  }
}

function SkillSpecimenCard({
  skill,
  code,
  onOpenDetail,
}: {
  skill: Skill;
  code: string;
  onOpenDetail: () => void;
}) {
  const download = getSkillDownload(skill);
  const { showToast } = usePublicToast();
  return (
    <article className={`v2-skill-card v3-stage--${skill.category}`}>
      <div className="v2-skill-card__meta">
        <span className="v3-skill-id">
          <b className="v3-skill-no">{code}</b>
          <span>{SKILL_CATEGORY_LABELS[skill.category]}</span>
        </span>
        <span className="v3-skill-scope">{SKILL_APPLICABLE_ROLE}</span>
      </div>
      <h3>
        <Link href={`/skills/${skill.id}`} onClick={onOpenDetail}>
          {skill.name}
        </Link>
      </h3>
      <p>{skill.introduction}</p>
      <div className="v2-skill-card__foot">
        <Link href={`/skills/${skill.id}`} className="v2-link-more" onClick={onOpenDetail}>
          查看详情<ArrowUpRight />
        </Link>
        {download ? (
          <a
            className="v2-btn v2-btn--ghost v2-btn--small"
            href={download.href}
            download={download.filename}
            target={download.external ? '_blank' : undefined}
            rel={download.external ? 'noopener noreferrer' : undefined}
            onClick={() => showToast(downloadToastLabel(download.filename))}
          >
            {skillDownloadLabel(download.filename)}
          </a>
        ) : null}
      </div>
    </article>
  );
}

export default function SkillsPage() {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const search = useSyncExternalStore(
    subscribeWindowSearch,
    getWindowSearchSnapshot,
    getServerSearchSnapshot,
  );
  const urlParams = useMemo(() => new URLSearchParams(search.startsWith('?') ? search.slice(1) : search), [search]);
  const rawCategory = urlParams.get('category');
  const category = parseSkillCategory(rawCategory);
  const draftKeyword = urlParams.get('q') ?? '';
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const restoredRef = useRef(false);
  const skipFilterResetRef = useRef(true);
  const filterKey = `${category ?? 'all'}::${draftKeyword}`;

  const syncUrl = (nextCategory?: SkillCategory, nextKeyword = draftKeyword) => {
    const params = new URLSearchParams();
    if (nextCategory) params.set('category', nextCategory);
    if (nextKeyword.trim()) params.set('q', nextKeyword.trim());
    replaceWindowSearch(params);
  };

  useEffect(() => {
    if (rawCategory && !category) {
      const next = new URLSearchParams();
      if (draftKeyword.trim()) next.set('q', draftKeyword.trim());
      replaceWindowSearch(next);
    }
  }, [rawCategory, category, draftKeyword]);

  useEffect(() => {
    fetchSkillsList()
      .then((data) => {
        setSkills(data ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (skipFilterResetRef.current) {
      skipFilterResetRef.current = false;
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      setVisibleCount(PAGE_SIZE);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [filterKey]);

  useEffect(() => {
    if (loading || restoredRef.current) return;
    restoredRef.current = true;
    try {
      const raw = sessionStorage.getItem(SKILLS_LIST_STATE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as SkillsListState;
      const params = readWindowSearchParams();
      const currentCategory = parseSkillCategory(params.get('category')) ?? '';
      const currentKeyword = params.get('q') ?? '';
      if ((saved.category ?? '') !== currentCategory) return;
      if ((saved.q ?? '') !== currentKeyword) return;
      window.requestAnimationFrame(() => {
        if (saved.visibleCount > PAGE_SIZE) {
          setVisibleCount(saved.visibleCount);
        }
        window.scrollTo(0, saved.scrollY || 0);
      });
    } catch {
      // ignore malformed cache
    }
  }, [loading]);

  const keywordFilteredSkills = useMemo(() => {
    if (!draftKeyword.trim()) return skills;
    return filterSkillsByKeyword(skills, draftKeyword);
  }, [skills, draftKeyword]);

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: keywordFilteredSkills.length,
    };
    for (const item of SKILL_CATEGORY_ORDER) {
      counts[item] = keywordFilteredSkills.filter((skill) => skill.category === item).length;
    }
    return counts;
  }, [keywordFilteredSkills]);

  const filtered = useMemo(
    () => filterSkillsByCategory(keywordFilteredSkills, category),
    [keywordFilteredSkills, category],
  );

  const featured = useMemo(() => pickFeaturedSkills(skills, 3), [skills]);
  const showFeatured = featured.length > 0 && !category && !draftKeyword.trim();
  const visible = filtered.slice(0, visibleCount);
  const remaining = Math.max(filtered.length - visible.length, 0);
  const stageCount = SKILL_CATEGORY_ORDER.length;
  const markdownCount = skills.filter((skill) => Boolean(skill.file_path)).length;

  const saveListState = () => {
    persistSkillsListState({
      visibleCount,
      scrollY: window.scrollY,
      category,
      q: draftKeyword,
    });
  };

  if (loading) {
    return <div className="v2-loading">正在加载技能库…</div>;
  }

  return (
    <div className="v2-page v3-skills">
      <div className="v2-archive-hero">
        <div>
          <h1 className="v2-page-title">
            设计技能库 <em lang="en">Methods &amp; Skills</em>
          </h1>
          <p className="v2-page-desc">
            覆盖需求分析、用户分析、方案设计、设计验收与效果验证五大阶段，支持即查即用与 Skill 下载
          </p>
        </div>
        <div className="v2-stat-row v2-stat-row--skills">
          <div className="v2-stat-card">
            <strong>{skills.length} 项</strong>
            <span>方法工具</span>
          </div>
          <div className="v2-stat-card">
            <strong>{stageCount} 大阶段</strong>
            <span>设计流程</span>
          </div>
          <div className="v2-stat-card">
            <strong>Markdown</strong>
            <span>配套附件 {markdownCount}</span>
          </div>
        </div>
      </div>

      {showFeatured ? (
        <section className="v2-skill-featured">
          <h2 className="v3-eyebrow">
            <i aria-hidden="true" />
            高频推荐样张
            <span lang="en">FEATURED SAMPLES · {pad2(featured.length)}</span>
          </h2>
          <div className="v3-tabs v3-tabs--wide">
            {featured.map((skill, index) => (
              <IndexTab
                key={skill.id}
                skill={skill}
                index={index + 1}
                tone={FEATURED_TONES[index % FEATURED_TONES.length]}
                prefix="TOP"
                onClick={saveListState}
              >
                <span className="v3-tab__foot">
                  <span className="v3-tab__stage">适用：{SKILL_APPLICABLE_ROLE}</span>
                  <span className="v3-tab__cta">查看详情 <ArrowUpRight /></span>
                </span>
              </IndexTab>
            ))}
          </div>
        </section>
      ) : null}

      <div className="v2-toolbar-dock">
        <div className="v2-toolbar v2-toolbar--sticky">
          <div className="v2-filter-row">
            <button
              type="button"
              className={`v2-filter-pill${!category ? ' is-active' : ''}`}
              onClick={() => {
                syncUrl(undefined, draftKeyword);
              }}
            >
              全部 {tabCounts.all ?? 0}
            </button>
            {SKILL_CATEGORY_ORDER.map((item) => (
              <button
                type="button"
                key={item}
                className={`v2-filter-pill${category === item ? ' is-active' : ''}`}
                onClick={() => {
                  syncUrl(item, draftKeyword);
                }}
              >
                {SKILL_CATEGORY_LABELS[item]} {tabCounts[item] ?? 0}
              </button>
            ))}
          </div>
          <label className="v2-toolbar__search">
            <IconSearch size={15} />
            <input
              value={draftKeyword}
              onChange={(event) => {
                syncUrl(category, event.target.value);
              }}
              placeholder="按关键词筛选技能名称或场景..."
              aria-label="按关键词筛选技能"
            />
          </label>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="v2-empty">
          {draftKeyword.trim()
            ? `未找到与「${draftKeyword.trim()}」相关的技能`
            : `暂无${category ? SKILL_CATEGORY_LABELS[category] : ''}技能`}
        </div>
      ) : (
        <div className="v2-filter-fade" key={filterKey}>
          <div className="v2-skill-grid">
            {visible.map((skill) => (
              <SkillSpecimenCard
                key={skill.id}
                skill={skill}
                code={skillCode(skills.indexOf(skill))}
                onOpenDetail={saveListState}
              />
            ))}
          </div>
          <div className="v2-skill-more">
            <span className="v2-section-meta">
              当前展示第 1–{visible.length} 项 · 共 {filtered.length} 项设计技能
            </span>
            {remaining > 0 ? (
              <button
                type="button"
                className="v2-btn v2-btn--more"
                onClick={() => setVisibleCount(visibleCount + PAGE_SIZE)}
              >
                加载更多技能（剩余 {remaining} 项）
              </button>
            ) : (
              <span className="v2-section-meta">已展示全部匹配技能</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
