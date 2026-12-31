'use client';

import { preserveLocaleQuery } from '@/lib/i18n/locale';
import { useI18n } from '@/components/providers/I18nProvider';
import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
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
import { IconDownload, IconSearch, IconView } from '@/components/v2/PublicIcons';
import { skillApplicabilityLabel } from '@/lib/skill-display';
import { SectionHead, TitleAside } from '@/components/v3/PrintMarks';
import { ArrowRight } from '@/components/v3/V3Arrows';

type SearchScope = 'all' | 'articles' | 'skills';

function parseScope(raw: string | null): SearchScope {
  if (raw === 'articles' || raw === 'skills') return raw;
  return 'all';
}

function buildSearchHref(query: string, scope: SearchScope): string {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  if (scope !== 'all') params.set('scope', scope);
  const text = preserveLocaleQuery(params, window.location.search).toString();
  return text ? `/search?${text}` : '/search';
}

function SearchContent() {
  const i18n = useI18n();
  const { t } = i18n;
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
    searchPublicContent(initialQ, i18n.locale)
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
  }, [initialQ, i18n.locale]);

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
      <section className="v2-search-hero">
        <div className="v2-section-head">
          <h1 className="v2-page-title">
            {t('全站检索')} <TitleAside en="Search" />
          </h1>
          <span className="v2-section-meta">
            {t('同步检索历期 {articles} 篇精选文章与 {skills} 项设计技能', { articles: articleTotal, skills: skillTotal })}
          </span>
        </div>
        <form
          className="v2-search-hero__form"
          onSubmit={(event) => {
            event.preventDefault();
            submit(query);
          }}
        >
          <IconSearch size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('搜索文章、期号或设计技能...')}
            aria-label={t('搜索文章、期号或设计技能')}
          />
          {query ? (
            <button
              type="button"
              className="pc-public-header__search-clear"
              aria-label={t('清空搜索')}
              onClick={() => {
                setQuery('');
                submit('');
              }}
            >
              ×
            </button>
          ) : null}
          <button type="submit" className="v2-btn v2-btn--primary">
            {t('搜索')}
          </button>
        </form>
        <div className="v2-search-hot">
          <span>{t('热门检索：')}</span>
          {i18n.hotKeywords.map((keyword) => (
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
        <div className="v2-toolbar v3-search-tabs">
          <div className="v2-filter-row">
            <button
              type="button"
              className={`v2-filter-pill${scope === 'all' ? ' is-active' : ''}`}
              onClick={() => submit(initialQ, 'all')}
            >
              {t('全部结果')} {searched ? articles.length + skills.length : ''}
            </button>
            <button
              type="button"
              className={`v2-filter-pill${scope === 'articles' ? ' is-active' : ''}`}
              onClick={() => submit(initialQ, 'articles')}
            >
              {t('精选文章')} {searched ? articles.length : ''}
            </button>
            <button
              type="button"
              className={`v2-filter-pill${scope === 'skills' ? ' is-active' : ''}`}
              onClick={() => submit(initialQ, 'skills')}
            >
              {t('设计技能')} {searched ? skills.length : ''}
            </button>
          </div>
          {initialQ ? (
            <span className="v2-section-meta">
              {t('关键词「{q}」· 按相关度排序', { q: initialQ })}
            </span>
          ) : null}
        </div>
      </section>

      {loading ? <div className="v2-loading">{t('正在检索…')}</div> : null}

      {!loading && !searched ? (
        <div className="v2-empty v2-empty--guide">
          <p>{t('输入关键词，检索已发布文章与设计技能')}</p>
          <div className="v2-home-hero__actions v3-actions v3-actions--center">
            <Link href="/archive" className="v2-btn v2-btn--ghost">
              {t('浏览往期归档')}
            </Link>
            <Link href="/archive?category=ui_design" className="v2-btn v2-btn--ghost">
              {t('UI 设计')}
            </Link>
            <Link href="/archive?category=design_experience" className="v2-btn v2-btn--ghost">
              {i18n.category('design_experience')}
            </Link>
            <Link href="/archive?category=ai_frontier" className="v2-btn v2-btn--ghost">
              {t('AI 前沿')}
            </Link>
            <Link href="/skills" className="v2-btn v2-btn--ghost">
              {t('进入技能库')}
            </Link>
          </div>
        </div>
      ) : null}

      {!loading && searched && articles.length === 0 && skills.length === 0 ? (
        <div className="v2-empty v2-empty--guide">
          <p>{t('未找到与「{q}」相关的文章或技能', { q: initialQ })}</p>
          <div className="v2-home-hero__actions v3-actions v3-actions--center">
            <button
              type="button"
              className="v2-btn v2-btn--ghost"
              onClick={() => {
                setQuery('');
                submit('');
              }}
            >
              {t('清空关键词')}
            </button>
            <Link href="/archive" className="v2-btn v2-btn--ghost">
              {t('前往归档')}
            </Link>
            <Link href="/skills" className="v2-btn v2-btn--ghost">
              {t('前往技能库')}
            </Link>
          </div>
        </div>
      ) : null}

      {!loading && searched && scope !== 'skills' && articles.length > 0 ? (
        <section>
          <SectionHead
            title={t('精选文章')}
            en="Articles"
            extra={
              <>
                <span className="v2-section-meta">{t('共 {n} 篇匹配', { n: articles.length })}</span>
            {articles.length > 4 && !showAllArticles ? (
              <button
                type="button"
                className="v2-link-more"
                onClick={() => setShowAllArticles(true)}
              >
                {t('查看全部 {n} 篇', { n: articles.length })}<ArrowRight />
              </button>
            ) : null}
              </>
            }
          />
          <div className="v2-search-article-grid">
            {visibleArticles.map(({ article, issue_number, issue_id, special_badge }) => (
              <Link
                key={`${issue_id}-${article.id}`}
                href={buildAppHref(`/article/${article.id}`, { from: 'search' })}
                className="v2-article-card"
              >
                <div className="v2-article-card__meta">
                  <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                    <V2CategoryChip category={article.category} />
                    <span>{special_badge != null ? i18n.issueText(special_badge) : i18n.issue(issue_number)}</span>
                  </span>
                  <span>{i18n.date(article.published_at)}</span>
                </div>
                <h3>
                  <HighlightText text={article.title} query={initialQ} />
                </h3>
                <p>
                  <HighlightText text={preferredArticleSummary(article, i18n.locale)} query={initialQ} />
                </p>
                <div className="v2-article-card__foot">
                  <span>{t('来源：{source}', { source: article.source_name })}</span>
                  <span className="v2-link-more">{t('查看导读')}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {!loading && searched && scope !== 'articles' && skills.length > 0 ? (
        <section>
          <SectionHead
            title={t('匹配设计技能')}
            en="Methods"
            extra={
              <>
                <span className="v2-section-meta">{t('共 {n} 项匹配', { n: skills.length })}</span>
            {skills.length > 3 && !showAllSkills ? (
              <button
                type="button"
                className="v2-link-more"
                onClick={() => setShowAllSkills(true)}
              >
                {t('查看全部 {n} 项', { n: skills.length })}<ArrowRight />
              </button>
            ) : null}
              </>
            }
          />
          <div className="v2-skill-grid">
            {visibleSkills.map((skill) => {
              const download = getSkillDownload(skill);
              return (
                <article className={`v2-skill-card v3-stage--${skill.category}`} key={skill.id}>
                  <div className="v2-skill-card__meta">
                    <V2SkillCategoryChip category={skill.category} />
                    <span>{skillApplicabilityLabel(skill, i18n.locale)}</span>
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
                      <IconView size={14} />
                      {t('查看详情')}
                    </Link>
                    {download ? (
                      <a
                        className="v2-btn v2-btn--ghost v2-btn--small"
                        href={download.href}
                        download={download.filename}
                        target={download.external ? '_blank' : undefined}
                        rel={download.external ? 'noopener noreferrer' : undefined}
                        onClick={() => showToast(downloadToastLabel(download.filename, i18n.locale))}
                      >
                        <IconDownload size={14} />
                        {t('下载 Skill')}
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
          {t('已展示 {shown} / {total} 条 · 支持同时检索历期 {articles} 篇精选文章与 {skills} 项设计技能', {
            shown: shownCount,
            total: totalHits,
            articles: articleTotal,
            skills: skillTotal,
          })}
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
  const { t } = useI18n();
  return (
    <Suspense fallback={<div className="v2-loading">{t('正在加载检索…')}</div>}>
      <SearchPageInner />
    </Suspense>
  );
}
