'use client';

import { useEffect, useMemo, useState } from 'react';
import type { ArticleCategory, IssueHomePreview, Skill } from '@/types';
import { CATEGORY_LABELS, CATEGORY_ORDER, SITE_NAME, SITE_TAGLINE } from '@/lib/constants';
import {
  fetchLatestIssuePreview,
  fetchPublishedIssues,
  fetchSkillsList,
} from '@/lib/public-data-client';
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
  const [latest, setLatest] = useState<IssueHomePreview | null>(null);
  const [archiveCount, setArchiveCount] = useState(0);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [category, setCategory] = useState<ArticleCategory | 'all'>('all');

  useEffect(() => {
    Promise.all([
      fetchLatestIssuePreview(),
      fetchPublishedIssues(),
      fetchSkillsList(),
    ])
      .then(([issue, issues, skillList]) => {
        setLatest(issue);
        setArchiveCount(issues.filter((item) => item.status === 'published').length);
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
    return <div className="v2-empty">加载失败，请稍后刷新重试</div>;
  }

  if (!latest) {
    return (
      <div className="v2-empty">
        <p>首期周刊筹备中，敬请期待</p>
        <p>{SITE_TAGLINE}</p>
      </div>
    );
  }

  return (
    <div className="v2-page">
      <p
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          overflow: 'hidden',
          clip: 'rect(0 0 0 0)',
        }}
      >
        {SITE_NAME}
      </p>
      <HomeHeroBanner
        issue={latest}
        archiveCount={archiveCount || 1}
        articles={articles}
      />
      <FeaturedArticlesSection
        issueId={latest.id}
        issueNumber={latest.issue_number}
        issueArticleCount={latest.article_count}
        articles={featured}
      />

      <section>
        <div className="v2-section-head" style={{ marginBottom: 16 }}>
          <h2 className="v2-section-title">
            {category === 'all' ? '本期其余文章' : `本期${CATEGORY_LABELS[category]}`}
          </h2>
          <div className="v2-filter-row">
            <button
              type="button"
              className={`v2-filter-pill${category === 'all' ? ' is-active' : ''}`}
              onClick={() => setCategory('all')}
            >
              全部 {remaining.length}
            </button>
            {CATEGORY_ORDER.map((key) => (
              <button
                type="button"
                key={key}
                className={`v2-filter-pill${category === key ? ' is-active' : ''}`}
                onClick={() => setCategory(key)}
              >
                {CATEGORY_LABELS[key]} {latest.category_counts[key]}
              </button>
            ))}
          </div>
        </div>
        {filtered.length === 0 ? (
          <div className="v2-empty">
            {category === 'all' ? '本期文章已全部列入重点精读' : '本期暂无该分类文章'}
          </div>
        ) : (
          <div className="v2-article-grid">
            {filtered.map((article) => (
              <FeaturedArticleCard
                key={article.id}
                article={article}
                issueId={latest.id}
                issueNumber={latest.issue_number}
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
