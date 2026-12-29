'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { App } from 'antd';
import type { Article, Skill } from '@/types';
import { buildAppHref, parseBreadcrumbContext } from '@/lib/app-link';
import { fetchSkillsList } from '@/lib/public-data-client';
import {
  estimateReadingMinutes,
  extractMarkdownHeadings,
  resolveFocusTags,
  resolveKeyPoints,
  resolveRelatedSkills,
} from '@/lib/v2-content';
import { V2CategoryChip } from '@/components/v2/V2CategoryChip';
import { ArticleBody } from '@/components/v2/ArticleBody';
import { ReadOriginalButton } from '@/components/ReadOriginalButton';
import { ArticleAttachmentDownload } from '@/components/ArticleAttachmentDownload';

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
  const { message } = App.useApp();
  const searchParams = useSearchParams();
  const ctx = parseBreadcrumbContext(searchParams);
  const weeklyFrom =
    ctx.from === 'weekly' && ctx.weeklyFrom === 'archive'
      ? 'archive'
      : ctx.from === 'archive'
        ? 'archive'
        : 'home';

  const [skills, setSkills] = useState<Skill[]>([]);
  const keyPoints = resolveKeyPoints(article);
  const focusTags = resolveFocusTags(article);
  const headings = extractMarkdownHeadings(article.introduction);
  const relatedPreview = resolveRelatedSkills(article, skills);

  useEffect(() => {
    if (!(article.related_skill_ids ?? []).length) return;
    fetchSkillsList()
      .then((list) => setSkills(list ?? []))
      .catch(() => setSkills([]));
  }, [article.related_skill_ids]);

  const currentIndex = issueArticles.findIndex((item) => item.id === article.id);
  const prev = currentIndex > 0 ? issueArticles[currentIndex - 1] : null;
  const next =
    currentIndex >= 0 && currentIndex < issueArticles.length - 1
      ? issueArticles[currentIndex + 1]
      : null;
  const relatedReading = useMemo(
    () => issueArticles.filter((item) => item.id !== article.id).slice(0, 3),
    [issueArticles, article.id],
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
      message.success('链接已复制');
    } catch {
      message.error('复制失败');
    }
  };

  return (
    <div className="v2-page">
      <section className="v2-article-hero v2-glass-2">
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
              复制链接
            </button>
            <ReadOriginalButton
              url={article.original_url}
              linkStatus={article.link_status}
              articleId={article.id}
              size="middle"
              label="访问原文"
            />
          </div>
        </div>
        <h1>{article.title}</h1>
        {focusTags.length > 0 ? (
          <div className="v2-skill-chips" style={{ marginBottom: 16 }}>
            {focusTags.map((tag) => (
              <span className="v2-chip v2-chip--neutral" key={tag}>
                {tag}
              </span>
            ))}
          </div>
        ) : null}
        {keyPoints.length > 0 ? (
          <div className="v2-keypoint-grid">
            {keyPoints.map((point, index) => (
              <article
                key={`${point.title}-${index}`}
                className={`v2-keypoint-card ${index === keyPoints.length - 1 ? 'v2-glass-3' : 'v2-glass-2'}`}
              >
                <strong>
                  {point.title}
                </strong>
                <p>{point.summary}</p>
              </article>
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

        <article className="v2-read-card v2-glass-2">
          <ArticleBody content={article.introduction} />
          {article.attachment ? (
            <div style={{ marginTop: 16 }}>
              <ArticleAttachmentDownload attachment={article.attachment} size="middle" />
            </div>
          ) : null}
          {article.link_status === 'link_broken' ? (
            <p className="v2-page-desc" style={{ marginTop: 16 }}>
              原文链接暂时无法访问，您可复制链接后手动打开：
              <br />
              {article.original_url}
            </p>
          ) : null}
          <div
            className="v2-glass-3"
            style={{
              marginTop: 24,
              padding: 16,
              borderRadius: 16,
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
              alignItems: 'center',
            }}
          >
            <div>
              <strong>本文为周刊编辑整理导读，完整内容请见原文</strong>
              <div className="v2-section-meta">{article.original_url}</div>
            </div>
            <ReadOriginalButton
              url={article.original_url}
              linkStatus={article.link_status}
              articleId={article.id}
              label="前往原文"
            />
          </div>
        </article>

        <aside className="v2-featured-stack">
          <section className="v2-side-card v2-glass-2">
            <h2>文章信息</h2>
            <div className="v2-meta-list">
              <div>
                <span>所属期次</span>
                <span>{issueTitle}</span>
              </div>
              <div>
                <span>文章分类</span>
                <span>
                  <V2CategoryChip category={article.category} />
                </span>
              </div>
              <div>
                <span>内容来源</span>
                <span>{article.source_name}</span>
              </div>
              <div>
                <span>发布日期</span>
                <span>{article.published_at}</span>
              </div>
            </div>
          </section>
          {relatedPreview.length > 0 ? (
            <section className="v2-side-card v2-glass-2">
              <h2>关联 UED 技能</h2>
              {relatedPreview.map((skill) => (
                <Link
                  key={skill.id}
                  href={`/skills?skill=${encodeURIComponent(skill.id)}`}
                  className="v2-related-skill"
                >
                  <strong>{skill.name}</strong>
                  <p className="v2-page-desc">{skill.introduction}</p>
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
