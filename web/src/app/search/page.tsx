'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { SearchOutlined } from '@ant-design/icons';
import type { Skill } from '@/types';
import { buildAppHref } from '@/lib/app-link';
import { fetchPublishedIssues, fetchSkillsList } from '@/lib/public-data-client';
import { searchPublicContent, type SearchHit } from '@/lib/search-client';
import { preferredArticleSummary, preferredSkillSummary } from '@/lib/search-match';
import { getSkillDownload } from '@/lib/skill-utils';
import { V2CategoryChip } from '@/components/v2/V2CategoryChip';
import { V2SkillCategoryChip } from '@/components/v2/V2SkillCategoryChip';
import { HighlightText } from '@/components/v2/HighlightText';
import { downloadToastLabel, usePublicToast } from '@/components/v2/PublicToast';

type SearchScope = 'all' | 'articles' | 'skills';

const HOT_KEYWORDS = ['设计系统', '智能 UI', '摩擦设计', '同理心地图', '视觉验收'];

function parseScope(raw: string | null): SearchScope {
  if (raw === 'articles' || raw === 'skills') return raw;
  return 'all';
}

function buildSearchHref(query: string, scope: SearchScope): string {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  if (scope !== 'all') params.set('scope', scope);
  const text = params.toString();
  return text ? `/search?${text}` : '/search';
}

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = usePublicToast();
  const initialQ = searchParams.get('q') ?? '';
  const scope = parseScope(searchParams.get('scope'));
  const [query, setQuery] = useState(initialQ);
  const [articles, setArticles] = useState<SearchHit[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [articleTotal, setArticleTotal] = useState(0);
  const [skillTotal, setSkillTotal] = useState(0);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(Boolean(initialQ.trim()));
  const [showAllArticles, setShowAllArticles] = useState(false);
  const [showAllSkills, setShowAllSkills] = useState(false);

  useEffect(() => {
    Promise.all([fetchPublishedIssues(), fetchSkillsList()])
      .then(([issues, skillList]) => {
        const published = (issues ?? []).filter((issue) => issue.status === 'published');
        setArticleTotal(published.reduce((sum, issue) => sum + issue.article_count, 0));
        setSkillTotal((skillList ?? []).length);
      })
      .catch(() => {
        setArticleTotal(0);
        setSkillTotal(0);
      });
  }, []);

  useEffect(() => {
    if (!initialQ.trim()) {
      return;
    }

    let cancelled = false;
    searchPublicContent(initialQ)
      .then((results) => {
        if (cancelled) return;
        setArticles(results.articles);
        setSkills(results.skills);
        setSearched(true);
      })
      .catch(() => {
        if (cancelled) return;
        setArticles([]);
        setSkills([]);
        setSearched(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialQ]);

  const scopedArticles = scope === 'skills' ? [] : articles;
  const scopedSkills = scope === 'articles' ? [] : skills;
  const totalHits = scopedArticles.length + scopedSkills.length;

  const visibleArticles = useMemo(() => {
    if (scope === 'skills') return [];
    return showAllArticles ? articles : articles.slice(0, 4);
  }, [articles, scope, showAllArticles]);

  const visibleSkills = useMemo(() => {
    if (scope === 'articles') return [];
    return showAllSkills ? skills : skills.slice(0, 3);
  }, [skills, scope, showAllSkills]);

  const shownCount = visibleArticles.length + visibleSkills.length;

  const submit = (nextQuery: string, nextScope = scope) => {
    router.push(buildSearchHref(nextQuery, nextScope));
  };

  return (
    <div className="v2-page">
      <section className="v2-search-hero v2-glass-3">
        <div className="v2-section-head">
          <h1 className="v2-page-title">全站检索</h1>
          <span className="v2-section-meta">
            同步检索历期 {articleTotal} 篇精选文章与 {skillTotal} 项设计技能
          </span>
        </div>
        <form
          className="v2-search-hero__form"
          onSubmit={(event) => {
            event.preventDefault();
            submit(query);
          }}
        >
          <SearchOutlined />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索文章、期号或设计技能..."
            aria-label="搜索文章、期号或设计技能"
          />
          {query ? (
            <button
              type="button"
              className="pc-public-header__search-clear"
              aria-label="清空搜索"
              onClick={() => {
                setQuery('');
                submit('');
              }}
            >
              ×
            </button>
          ) : null}
          <button type="submit" className="v2-btn v2-btn--primary">
            搜索
          </button>
        </form>
        <div className="v2-search-hot">
          <span>热门检索：</span>
          {HOT_KEYWORDS.map((keyword) => (
            <button
              type="button"
              key={keyword}
              className="v2-filter-pill"
              onClick={() => submit(keyword)}
            >
              {keyword}
            </button>
          ))}
        </div>
        <div className="v2-toolbar" style={{ padding: 0, background: 'transparent', border: 0, boxShadow: 'none' }}>
          <div className="v2-filter-row">
            <button
              type="button"
              className={`v2-filter-pill${scope === 'all' ? ' is-active' : ''}`}
              onClick={() => submit(initialQ, 'all')}
            >
              全部结果 {searched ? articles.length + skills.length : ''}
            </button>
            <button
              type="button"
              className={`v2-filter-pill${scope === 'articles' ? ' is-active' : ''}`}
              onClick={() => submit(initialQ, 'articles')}
            >
              精选文章 {searched ? articles.length : ''}
            </button>
            <button
              type="button"
              className={`v2-filter-pill${scope === 'skills' ? ' is-active' : ''}`}
              onClick={() => submit(initialQ, 'skills')}
            >
              设计技能 {searched ? skills.length : ''}
            </button>
          </div>
          {initialQ ? (
            <span className="v2-section-meta">
              关键词「{initialQ}」· 按相关度排序
            </span>
          ) : null}
        </div>
      </section>

      {loading ? <div className="v2-loading">正在检索…</div> : null}

      {!loading && !searched ? (
        <div className="v2-empty v2-empty--guide">
          <p>输入关键词，检索已发布文章与设计技能</p>
          <div className="v2-search-hot" style={{ justifyContent: 'center' }}>
            <span>热门关键词：</span>
            {HOT_KEYWORDS.map((keyword) => (
              <button
                type="button"
                key={keyword}
                className="v2-filter-pill"
                onClick={() => submit(keyword)}
              >
                {keyword}
              </button>
            ))}
          </div>
          <div className="v2-home-hero__actions" style={{ justifyContent: 'center' }}>
            <Link href="/archive" className="v2-btn v2-btn--ghost">
              浏览往期归档
            </Link>
            <Link href="/skills" className="v2-btn v2-btn--ghost">
              进入技能库
            </Link>
          </div>
        </div>
      ) : null}

      {!loading && searched && articles.length === 0 && skills.length === 0 ? (
        <div className="v2-empty v2-empty--guide">
          <p>未找到与「{initialQ}」相关的文章或技能</p>
          <div className="v2-search-hot" style={{ justifyContent: 'center' }}>
            <span>试试这些热门词：</span>
            {HOT_KEYWORDS.map((keyword) => (
              <button
                type="button"
                key={keyword}
                className="v2-filter-pill"
                onClick={() => submit(keyword)}
              >
                {keyword}
              </button>
            ))}
          </div>
          <div className="v2-home-hero__actions" style={{ justifyContent: 'center' }}>
            <button
              type="button"
              className="v2-btn v2-btn--ghost"
              onClick={() => {
                setQuery('');
                submit('');
              }}
            >
              清空关键词
            </button>
            <Link href="/archive" className="v2-btn v2-btn--ghost">
              前往归档
            </Link>
            <Link href="/skills" className="v2-btn v2-btn--ghost">
              前往技能库
            </Link>
          </div>
        </div>
      ) : null}

      {!loading && searched && scope !== 'skills' && articles.length > 0 ? (
        <section>
          <div className="v2-section-head" style={{ marginBottom: 16 }}>
            <h2 className="v2-section-title">
              精选文章 <span className="v2-section-meta">共 {articles.length} 篇匹配</span>
            </h2>
            {articles.length > 4 && !showAllArticles ? (
              <button
                type="button"
                className="v2-link-more"
                style={{ background: 'none', border: 0, cursor: 'pointer' }}
                onClick={() => setShowAllArticles(true)}
              >
                查看全部 {articles.length} 篇 →
              </button>
            ) : null}
          </div>
          <div className="v2-search-article-grid">
            {visibleArticles.map(({ article, issue_number, issue_id }) => (
              <Link
                key={`${issue_id}-${article.id}`}
                href={buildAppHref(`/article/${article.id}`, { from: 'search' })}
                className="v2-article-card v2-glass-2"
              >
                <div className="v2-article-card__meta">
                  <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                    <V2CategoryChip category={article.category} />
                    <span>第 {issue_number} 期</span>
                  </span>
                  <span>{article.published_at}</span>
                </div>
                <h3>
                  <HighlightText text={article.title} query={initialQ} />
                </h3>
                <p>
                  <HighlightText text={preferredArticleSummary(article)} query={initialQ} />
                </p>
                <div className="v2-article-card__foot">
                  <span>来源：{article.source_name}</span>
                  <span className="v2-link-more">查看导读</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {!loading && searched && scope !== 'articles' && skills.length > 0 ? (
        <section>
          <div className="v2-section-head" style={{ marginBottom: 16 }}>
            <h2 className="v2-section-title">
              匹配设计技能 <span className="v2-section-meta">共 {skills.length} 项匹配</span>
            </h2>
            {skills.length > 3 && !showAllSkills ? (
              <button
                type="button"
                className="v2-link-more"
                style={{ background: 'none', border: 0, cursor: 'pointer' }}
                onClick={() => setShowAllSkills(true)}
              >
                查看全部 {skills.length} 项 →
              </button>
            ) : null}
          </div>
          <div className="v2-skill-grid">
            {visibleSkills.map((skill) => {
              const download = getSkillDownload(skill);
              return (
                <article className="v2-skill-card v2-glass-2" key={skill.id}>
                  <div className="v2-skill-card__meta">
                    <V2SkillCategoryChip category={skill.category} />
                    <span>{skill.file_path ?? skill.id}</span>
                  </div>
                  <h3>
                    <Link href={`/skills/${skill.id}`}>
                      <HighlightText text={skill.name} query={initialQ} />
                    </Link>
                  </h3>
                  <p>
                    <HighlightText text={preferredSkillSummary(skill)} query={initialQ} />
                  </p>
                  <div className="v2-skill-card__foot">
                    <Link href={`/skills/${skill.id}`} className="v2-link-more">
                      查看详情 →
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
                        下载 Skill
                      </a>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {!loading && searched && totalHits > 0 ? (
        <p className="v2-section-meta" style={{ textAlign: 'center' }}>
          已展示 {shownCount} / {totalHits} 条 · 支持同时检索历期 {articleTotal} 篇精选文章与 {skillTotal} 项设计技能
        </p>
      ) : null}
    </div>
  );
}

function SearchPageInner() {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const scope = searchParams.get('scope') ?? 'all';
  return <SearchContent key={`${q}::${scope}`} />;
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="v2-loading">正在加载检索…</div>}>
      <SearchPageInner />
    </Suspense>
  );
}
