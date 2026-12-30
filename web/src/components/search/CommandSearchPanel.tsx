'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Skill } from '@/types';
import { buildAppHref } from '@/lib/app-link';
import {
  loadPublicSearchIndex,
  previewPublicContent,
  type SearchHit,
} from '@/lib/search-client';
import { preferredArticleSummary, preferredSkillSummary } from '@/lib/search-match';
import { HighlightText } from '@/components/v2/HighlightText';
import { IconSearch } from '@/components/v2/PublicIcons';
import { ArrowDown, ArrowRight, ArrowUp } from '@/components/v3/V3Arrows';

const HOT_KEYWORDS = ['设计系统', '智能 UI', '摩擦设计', '同理心地图', '视觉验收'];

interface CommandSearchPanelProps {
  open: boolean;
  initialQuery?: string;
  onClose: () => void;
}

type PreviewItem =
  | { kind: 'article'; hit: SearchHit }
  | { kind: 'skill'; skill: Skill };

export function CommandSearchPanel({
  open,
  initialQuery = '',
  onClose,
}: CommandSearchPanelProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [articles, setArticles] = useState<SearchHit[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [resultQuery, setResultQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (!q) {
      return;
    }

    let cancelled = false;
    loadPublicSearchIndex()
      .then((index) => {
        if (cancelled) return;
        const preview = previewPublicContent(index, q, 4, 4);
        setArticles(preview.articles);
        setSkills(preview.skills);
        setActiveIndex(0);
        setResultQuery(q);
      })
      .catch(() => {
        if (cancelled) return;
        setArticles([]);
        setSkills([]);
        setResultQuery(q);
      });

    return () => {
      cancelled = true;
    };
  }, [open, query]);

  const loading = Boolean(query.trim()) && resultQuery !== query.trim();

  const previewArticles = useMemo(
    () => (query.trim() ? articles : []),
    [articles, query],
  );
  const previewSkills = useMemo(
    () => (query.trim() ? skills : []),
    [skills, query],
  );

  const items = useMemo<PreviewItem[]>(() => {
    return [
      ...previewArticles.map((hit) => ({ kind: 'article' as const, hit })),
      ...previewSkills.map((skill) => ({ kind: 'skill' as const, skill })),
    ];
  }, [previewArticles, previewSkills]);

  const goSearchPage = (nextQuery: string) => {
    const q = nextQuery.trim();
    onClose();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  const openItem = (item: PreviewItem) => {
    onClose();
    if (item.kind === 'article') {
      router.push(buildAppHref(`/article/${item.hit.article.id}`, { from: 'search' }));
      return;
    }
    router.push(`/skills/${item.skill.id}`);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((current) =>
          items.length === 0 ? 0 : (current + 1) % items.length,
        );
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((current) =>
          items.length === 0 ? 0 : (current - 1 + items.length) % items.length,
        );
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        const selected = items[activeIndex];
        if (selected) {
          onClose();
          if (selected.kind === 'article') {
            router.push(
              buildAppHref(`/article/${selected.hit.article.id}`, { from: 'search' }),
            );
            return;
          }
          router.push(`/skills/${selected.skill.id}`);
          return;
        }
        const q = query.trim();
        onClose();
        router.push(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, items, activeIndex, query, onClose, router]);

  if (!open) return null;

  return (
    <div className="v2-cmdk" role="dialog" aria-modal="true" aria-label="全站搜索">
      <button
        type="button"
        className="v2-cmdk__mask"
        aria-label="关闭搜索面板"
        onClick={onClose}
      />
      <div className="v2-cmdk__panel">
        <form
          className="v2-cmdk__form"
          onSubmit={(event) => {
            event.preventDefault();
            const selected = items[activeIndex];
            if (selected && query.trim()) {
              openItem(selected);
              return;
            }
            goSearchPage(query);
          }}
        >
          <IconSearch size={16} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索文章、期号或设计技能..."
            aria-label="搜索文章、期号或设计技能"
          />
          <kbd className="pc-public-header__search-kbd">Esc</kbd>
        </form>

        {!query.trim() ? (
          <div className="v2-cmdk__empty">
            <p>输入关键词，预览文章与技能</p>
            <div className="v2-search-hot">
              <span>热门检索：</span>
              {HOT_KEYWORDS.map((keyword) => (
                <button
                  type="button"
                  key={keyword}
                  className="v2-filter-pill"
                  onClick={() => setQuery(keyword)}
                >
                  {keyword}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {query.trim() && loading ? <div className="v2-loading">正在检索…</div> : null}

        {query.trim() && !loading && items.length === 0 ? (
          <div className="v2-cmdk__empty">
            <p>未找到相关文章或技能</p>
            <div className="v2-home-hero__actions v3-actions">
              <button type="button" className="v2-btn v2-btn--ghost v2-btn--small" onClick={() => setQuery('')}>
                清空关键词
              </button>
              <button type="button" className="v2-btn v2-btn--ghost v2-btn--small" onClick={() => goSearchPage('')}>
                打开检索页
              </button>
            </div>
          </div>
        ) : null}

        {query.trim() && !loading && previewArticles.length > 0 ? (
          <section className="v2-cmdk__group">
            <h2>精选文章</h2>
            {previewArticles.map((hit, index) => (
              <button
                type="button"
                key={`${hit.issue_id}-${hit.article.id}`}
                className={`v2-cmdk__item${activeIndex === index ? ' is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => openItem({ kind: 'article', hit })}
              >
                <strong>
                  <HighlightText text={hit.article.title} query={query} />
                </strong>
                <span>
                  <HighlightText
                    text={preferredArticleSummary(hit.article)}
                    query={query}
                  />
                </span>
              </button>
            ))}
          </section>
        ) : null}

        {query.trim() && !loading && previewSkills.length > 0 ? (
          <section className="v2-cmdk__group">
            <h2>设计技能</h2>
            {previewSkills.map((skill, index) => {
              const itemIndex = previewArticles.length + index;
              return (
                <button
                  type="button"
                  key={skill.id}
                  className={`v2-cmdk__item${activeIndex === itemIndex ? ' is-active' : ''}`}
                  onMouseEnter={() => setActiveIndex(itemIndex)}
                  onClick={() => openItem({ kind: 'skill', skill })}
                >
                  <strong>
                    <HighlightText text={skill.name} query={query} />
                  </strong>
                  <span>
                    <HighlightText text={preferredSkillSummary(skill)} query={query} />
                  </span>
                </button>
              );
            })}
          </section>
        ) : null}

        {query.trim() && !loading && items.length > 0 ? (
          <div className="v2-cmdk__foot">
            <span><ArrowUp /><ArrowDown /><span className="v3-sr-only">上下方向键</span> 切换 · Enter 打开 · Esc 关闭</span>
            <button type="button" className="v2-link-more" onClick={() => goSearchPage(query)}>
              查看全部结果<ArrowRight />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
