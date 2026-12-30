'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { Article, Skill } from '@/types';
import { buildAppHref, parseBreadcrumbContext } from '@/lib/app-link';
import { fetchSkillsList } from '@/lib/public-data-client';
import {
  estimateReadingMinutes,
  extractMarkdownHeadings,
  resolveFocusTags,
  resolveInfographic,
  resolveKeyPoints,
  resolveRelatedSkills,
  resolveUedTakeaway,
} from '@/lib/v2-content';
import { preferredSkillSummary } from '@/lib/search-match';
import { V2CategoryChip } from '@/components/v2/V2CategoryChip';
import { ArticleBody } from '@/components/v2/ArticleBody';
import { ArticleInfographic } from '@/components/v2/ArticleInfographic';
import { ReadOriginalButton } from '@/components/ReadOriginalButton';
import { ArticleAttachmentDownload } from '@/components/ArticleAttachmentDownload';
import { IconCopy } from '@/components/v2/PublicIcons';
import { SectionHead } from '@/components/v3/PrintMarks';
import { FeaturedArticleCard } from '@/components/home/FeaturedArticleCard';

export function ArticlePageClient({
  article,
  issueId,
  issueNumber,
  issueTitle,
  issueArticles,
}: {
  article: Article;
  issueId: string;
  issueNumber: number;
  issueTitle: string;
  issueArticles: Article[];
}) {
  const searchParams = useSearchParams();
  const ctx = parseBreadcrumbContext(searchParams);
  const weeklyFrom =
    ctx.from === 'weekly' && ctx.weeklyFrom === 'archive'
      ? 'archive'
      : ctx.from === 'archive'
        ? 'archive'
        : 'home';

  const [skills, setSkills] = useState<Skill[]>([]);
  const [copied, setCopied] = useState(false);
  const keyPoints = resolveKeyPoints(article);
  const focusTags = resolveFocusTags(article);
  const infographic = resolveInfographic(article);
  const uedTakeaway = resolveUedTakeaway(article);
  const headings = extractMarkdownHeadings(article.introduction);
  const relatedPreview = resolveRelatedSkills(article, skills);

  useEffect(() => {
    fetchSkillsList()
      .then((list) => setSkills(list ?? []))
      .catch(() => setSkills([]));
  }, []);

  const currentIndex = issueArticles.findIndex((item) => item.id === article.id);
  const prev = currentIndex > 0 ? issueArticles[currentIndex - 1] : null;
  const next =
    currentIndex >= 0 && currentIndex < issueArticles.length - 1
      ? issueArticles[currentIndex + 1]
      : null;
  const relatedReading = useMemo(
    () =>
      issueArticles
        .filter((item) => item.id !== article.id && item.id !== next?.id)
        .slice(0, 3),
    [issueArticles, article.id, next?.id],
  );

  const articleHref = (item: Article) =>
    buildAppHref(`/article/${item.id}`, {
      from: ctx.from === 'search' ? 'search' : 'weekly',
      issueId,
      issueNumber,
      weeklyFrom,
    });

  const issueHref = buildAppHref(`/weekly/${issueId}`, {
    from: weeklyFrom === 'archive' ? 'archive' : 'home',
  });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="v2-page v2-article-page">
      <section className="v2-article-hero">
        <div className="v2-article-hero__top">
          <div className="v2-article-card__meta">
            <V2CategoryChip category={article.category} />
            <span>
              来源：{article.source_name} · {article.published_at} · 预计阅读{' '}
              {estimateReadingMinutes(article.introduction)} 分钟
            </span>
          </div>
          <div className="v2-home-hero__actions v3-actions">
            <button type="button" className="v2-btn v2-btn--ghost v2-btn--small" onClick={handleCopy}>
              <IconCopy size={14} />
              {copied ? '已复制' : '复制链接'}
            </button>
            <ReadOriginalButton
              url={article.original_url}
              linkStatus={article.link_status}
              articleId={article.id}
              size="middle"
              label="阅读原文 ↗"
              showIcon={false}
            />
          </div>
        </div>
        <h1>{article.title}</h1>
        {focusTags.length > 0 ? (
          <div className="v2-article-focus-tags">
            {focusTags.map((tag) => (
              <span className="v2-article-focus-tag" key={tag}>
                {tag}
              </span>
            ))}
          </div>
        ) : null}
      </section>

      <div className="v2-article-layout v2-article-layout--no-toc v3-article-layout">
        <article className="v2-read-card">
          <div className="v2-read-stack">
            {keyPoints.length > 0 ? (
              <section className="v2-article-keypoints" aria-label="核心要点">
                <h2 className="v2-article-block-title">核心要点</h2>
                <div className="v2-keypoint-grid">
                  {keyPoints.map((point, index) => (
                    <article key={`${point.title}-${index}`} className="v2-keypoint-card">
                      <span className="v2-keypoint-card__index">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <strong>{point.title}</strong>
                      <p>{point.summary}</p>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}

            {infographic ? <ArticleInfographic data={infographic} /> : null}

            <section className="v2-article-guide">
              <ArticleBody content={article.introduction} />
              {uedTakeaway ? (
                <aside className="v2-takeaway">
                  <h2>EDITORIAL NOTE · 设计落地启示</h2>
                  <p>{uedTakeaway}</p>
                </aside>
              ) : null}
            </section>

            {article.attachment ? (
              <div>
                <ArticleAttachmentDownload attachment={article.attachment} size="middle" />
              </div>
            ) : null}
            {article.link_status === 'link_broken' ? (
              <p className="v2-page-desc">
                原文链接暂时无法访问，您可复制链接后手动打开：
                <br />
                {article.original_url}
              </p>
            ) : null}

            <div className="v2-read-cta">
              <div>
                <strong>本文为周刊编辑整理导读，完整内容请见原文</strong>
                <div className="v2-section-meta">{article.original_url}</div>
              </div>
              <ReadOriginalButton
                url={article.original_url}
                linkStatus={article.link_status}
                articleId={article.id}
                size="large"
                label="阅读原文 ↗"
                showIcon={false}
              />
            </div>
          </div>
        </article>

        <aside className="v2-featured-stack v3-rail">
          {headings.length > 0 ? (
            <section className="v2-side-card">
              <h2>本文目录</h2>
              {headings.map((heading) => (
                <a key={heading.id} href={`#${heading.id}`} className="v2-toc-link">
                  {heading.text}
                </a>
              ))}
            </section>
          ) : null}
          {relatedPreview.length > 0 ? (
            <section className="v2-side-card">
              <h2>同主题技能</h2>
              {relatedPreview.map((skill, index) => (
                <Link
                  key={skill.id}
                  href={`/skills/${encodeURIComponent(skill.id)}`}
                  className="v2-related-skill"
                >
                  <span className="v3-rail__num">{String(index + 1).padStart(2, '0')}</span>
                  <span className="v3-rail__text">
                    <strong>{skill.name}</strong>
                    <span className="v2-related-skill__desc">{preferredSkillSummary(skill)}</span>
                  </span>
                </Link>
              ))}
            </section>
          ) : null}
        </aside>
      </div>

      <div className="v2-pager">
        {prev ? (
          <Link href={articleHref(prev)}>
            <span>← 返回上一篇</span>
            <strong>{prev.title}</strong>
          </Link>
        ) : (
          <Link href={issueHref}>
            <span>← 返回第 {issueNumber} 期</span>
            <strong>{issueTitle}</strong>
          </Link>
        )}
        {next ? (
          <Link href={articleHref(next)} className="v3-pager__next">
            <span>下一篇 →</span>
            <strong>{next.title}</strong>
          </Link>
        ) : (
          <span />
        )}
      </div>

      {relatedReading.length > 0 ? (
        <section>
          <SectionHead
            title="本期延伸阅读"
            en="Further reading"
            extra={
              prev ? (
                <Link href={issueHref} className="v3-text-link">
                  返回第 {issueNumber} 期 →
                </Link>
              ) : null
            }
          />
          <div className="v2-article-grid v3-entries">
            {relatedReading.map((item) => (
              <FeaturedArticleCard
                key={item.id}
                article={item}
                href={articleHref(item)}
                index={issueArticles.findIndex((entry) => entry.id === item.id) + 1}
              />
            ))}
          </div>
        </section>
      ) : null}

      {prev && relatedReading.length === 0 ? (
        <div>
          <Link href={issueHref} className="v2-btn v2-btn--ghost">
            返回第 {issueNumber} 期
          </Link>
        </div>
      ) : null}
    </div>
  );
}
