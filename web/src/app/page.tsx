'use client';

import { useLocalizedIssue, useLocalizedSkills, useI18n } from '@/components/providers/I18nProvider';
import { useEffect, useMemo, useState } from 'react';
import type { ArticleCategory, IssueHomePreview, Skill } from '@/types';
import { CATEGORY_ORDER } from '@/lib/constants';
import { fetchLatestIssuePreview, fetchSkillsList } from '@/lib/public-data-client';
import { buildAppHref } from '@/lib/app-link';
import { isSpecialIssue } from '@/lib/v3-editorial';
import { SectionHead } from '@/components/v3/PrintMarks';
import { useSpineBadgeCategory } from '@/components/v3/SpineBadgeStamp';
import {
  resolveFeaturedArticles,
  resolveIssueArticles,
} from '@/lib/v2-content';
import { HomeHeroBanner } from '@/components/home/HomeHeroBanner';
import { FeaturedArticlesSection } from '@/components/home/FeaturedArticlesSection';
import { HomeArchiveCTA } from '@/components/home/HomeArchiveCTA';
import { HomePageSkeleton } from '@/components/home/HomePageSkeleton';
import { FeaturedArticleCard } from '@/components/home/FeaturedArticleCard';

export default function HomePage() {
  const i18n = useI18n();
  const { t } = i18n;
  const [rawLatest, setLatest] = useState<IssueHomePreview | null>(null);
  const latest = useLocalizedIssue(rawLatest);
  const [rawSkills, setSkills] = useState<Skill[]>([]);
  const skills = useLocalizedSkills(rawSkills);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [category, setCategory] = useState<ArticleCategory | 'all'>('all');
  useSpineBadgeCategory(category === 'all' ? null : category);

  useEffect(() => {
    Promise.all([fetchLatestIssuePreview(), fetchSkillsList()])
      .then(([issue, skillList]) => {
        setLatest(issue);
        setSkills(skillList ?? []);
        setLoading(false);
      })
      .catch(() => {
        setError(true);
        setLoading(false);
      });
  }, []);

  const articles = useMemo(
    () => (latest ? resolveIssueArticles(latest) : []),
    [latest],
  );
  const featured = useMemo(
    () => (latest ? resolveFeaturedArticles(latest, articles) : []),
    [latest, articles],
  );
  const featuredIds = useMemo(
    () => new Set(featured.map((article) => article.id)),
    [featured],
  );
  const remaining = useMemo(
    () => articles.filter((article) => !featuredIds.has(article.id)),
    [articles, featuredIds],
  );
  const filtered = useMemo(() => {
    if (category === 'all') return remaining;
    return articles.filter((article) => article.category === category);
  }, [articles, category, remaining]);

  if (loading) {
    return <HomePageSkeleton />;
  }

  if (error) {
    return <div className="v2-empty">{t('加载失败，请稍后刷新重试')}</div>;
  }

  if (!latest) {
    return (
      <div className="v2-empty">
        <p>{t('首期周刊筹备中，敬请期待')}</p>
        <p>{t('每周精选 UI 设计、设计经验与 AI 前沿')}</p>
      </div>
    );
  }

  const ordered = [...featured, ...remaining];

  return (
    <div className="v2-page v3-home">
      <p className="v3-sr-only">{i18n.siteName}</p>
      <HomeHeroBanner issue={latest} articles={articles} />
      <FeaturedArticlesSection
        issueId={latest.id}
        issueNumber={latest.issue_number}
        issueArticleCount={latest.article_count}
        articles={featured}
        special={isSpecialIssue(latest)}
      />

      <section className="v3-more">
        <SectionHead
          title={category === 'all' ? t('本期其余文章') : t('本期{category}', { category: i18n.category(category) })}
          en="More in this issue"
          extra={
            <div className="v2-filter-row v3-filter-row--compact">
              <button
                type="button"
                className={`v2-filter-pill${category === 'all' ? ' is-active' : ''}`}
                aria-pressed={category === 'all'}
                onClick={() => setCategory('all')}
              >
                {t('全部')} {remaining.length}
              </button>
              {CATEGORY_ORDER.map((key) => (
                <button
                  type="button"
                  key={key}
                  className={`v2-filter-pill${category === key ? ' is-active' : ''}`}
                  aria-pressed={category === key}
                  onClick={() => setCategory(key)}
                >
                  {i18n.category(key)} {latest.category_counts[key]}
                </button>
              ))}
            </div>
          }
        />
        {filtered.length === 0 ? (
          <div className="v2-empty">
            {category === 'all' ? t('本期文章已全部列入重点精读') : t('本期暂无该分类文章')}
          </div>
        ) : (
          <div className="v2-article-grid v3-entries">
            {filtered.map((article) => (
              <FeaturedArticleCard
                key={article.id}
                article={article}
                index={ordered.findIndex((item) => item.id === article.id) + 1}
                href={buildAppHref(`/article/${article.id}`, {
                  from: 'home',
                  issueId: latest.id,
                  issueNumber: latest.issue_number,
                })}
                featuredMark={category !== 'all' && featuredIds.has(article.id)}
              />
            ))}
          </div>
        )}
      </section>

      <HomeArchiveCTA skills={skills} />
    </div>
  );
}
