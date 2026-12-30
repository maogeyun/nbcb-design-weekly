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
      <section className="v2-article-hero v2-glass-1">
        <div className="v2-article-hero__top">
          <div className="v2-article-card__meta">
            <V2CategoryChip category={article.category} />
            <span>
              来源：{article.source_name} · {article.published_at} · 预计阅读{' '}
              {estimateReadingMinutes(article.introduction)} 分钟
            </span>
          </div>
          <div className="v2-home-hero__actions" style={{ marginTop: 0 }}>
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

      <div
        className={`v2-article-layout${headings.length === 0 ? ' v2-article-layout--no-toc' : ''}`}
      >
        {headings.length > 0 ? (
          <aside className="v2-side-card v2-glass-2">
            <h2>本文目录</h2>
            {headings.map((heading) => (
              <a key={heading.id} href={`#${heading.id}`} className="v2-toc-link">
                {heading.text}
              </a>
            ))}
          </aside>
        ) : null}

        <article className="v2-read-card v2-glass-1">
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
                <aside className="v2-ued-takeaway">
                  <h2>银行 UED 落地启示</h2>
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

            <div className="v2-read-cta v2-glass-3">
              <div>
                <strong>本文为周刊编辑整理导读，完整内容请见原文</strong>
                <div className="v2-section-meta">{article.original_url}</div>
              </div>
              <ReadOriginalButton
                url={article.original_url}
                linkStatus={article.link_status}
                articleId={article.id}
                label="阅读原文 ↗"
                showIcon={false}
              />
            </div>
          </div>
        </article>

        <aside className="v2-featured-stack">
          {relatedPreview.length > 0 ? (
            <section className="v2-side-card v2-glass-2">
              <h2>同主题技能</h2>
              {relatedPreview.map((skill) => (
                <Link
                  key={skill.id}
                  href={`/skills/${encodeURIComponent(skill.id)}`}
                  className="v2-related-skill"
                >
                  <strong>{skill.name}</strong>
                  <p className="v2-related-skill__desc">{preferredSkillSummary(skill)}</p>
                </Link>
              ))}
            </section>
          ) : null}
        </aside>
      </div>

      <div className="v2-pager">
        {prev ? (
          <Link href={articleHref(prev)} className="v2-glass-2">
            <span>← 返回上一篇</span>
            <strong>{prev.title}</strong>
          </Link>
        ) : (
          <Link href={issueHref} className="v2-glass-2">
            <span>← 返回第 {issueNumber} 期</span>
            <strong>{issueTitle}</strong>
          </Link>
        )}
        {next ? (
          <Link href={articleHref(next)} className="v2-glass-2" style={{ textAlign: 'right' }}>
            <span>下一篇 →</span>
            <strong>{next.title}</strong>
          </Link>
        ) : (
          <span />
        )}
      </div>

      {relatedReading.length > 0 ? (
        <section>
          <div className="v2-section-head" style={{ marginBottom: 16 }}>
            <h2 className="v2-section-title">本期延伸阅读</h2>
          </div>
          <div className="v2-article-grid">
            {relatedReading.map((item) => (
              <Link key={item.id} href={articleHref(item)} className="v2-article-card v2-glass-2">
                <div className="v2-article-card__meta">
                  <V2CategoryChip category={item.category} />
                  <span>{item.published_at}</span>
                </div>
                <h3>{item.title}</h3>
                <div className="v2-article-card__foot">
                  <span>{item.source_name}</span>
                  <span className="v2-link-more">查看导读</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {prev ? (
        <div>
          <Link href={issueHref} className="v2-btn v2-btn--ghost">
            返回第 {issueNumber} 期
          </Link>
        </div>
      ) : null}
    </div>
  );
}
