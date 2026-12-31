'use client';

import { useLocalizedArticle, useLocalizedArticles, useI18n, useLocaleOverlay, useLocalizedIssue, useLocalizedSkills } from '@/components/providers/I18nProvider';
import { SharePosterButton } from '@/components/share-poster/SharePosterButton';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { Article, IssueDetail, Skill } from '@/types';
import { mapArticlePoster } from '@/lib/share-poster';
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
import { buildSkillCodes, pad2 } from '@/lib/v3-editorial';
import { V2CategoryChip } from '@/components/v2/V2CategoryChip';
import { ArticleBody } from '@/components/v2/ArticleBody';
import { ArticleInfographic } from '@/components/v2/ArticleInfographic';
import { ReadOriginalButton } from '@/components/ReadOriginalButton';
import { ArticleAttachmentDownload } from '@/components/ArticleAttachmentDownload';
import { BlockTitle, SectionHead } from '@/components/v3/PrintMarks';
import { RelatedSkill } from '@/components/v3/RelatedSkill';
import { FeaturedArticleCard } from '@/components/home/FeaturedArticleCard';
import { ArrowLeft, ArrowRight } from '@/components/v3/V3Arrows';

export function ArticlePageClient({
  article: rawArticle,
  issueId,
  issueNumber,
  issueTitle: rawIssueTitle,
  specialLabel: rawSpecialLabel,
  issueArticles: rawIssueArticles,
  posterIssue: rawPosterIssue,
}: {
  article: Article;
  issueId: string;
  issueNumber: number;
  issueTitle: string;
  specialLabel?: string;
  issueArticles: Article[];
  posterIssue: IssueDetail;
}) {
  const i18n = useI18n();
  const { t, locale } = i18n;
  const issueArticles = useLocalizedArticles(rawIssueArticles);
  const article = useLocalizedArticle(rawArticle);
  const posterIssue = useLocalizedIssue(rawPosterIssue);
  const searchParams = useSearchParams();
  const overlay = useLocaleOverlay();
  const issueText = (field: 'title' | 'special_badge', base: string) => {
    const value = overlay.issues[issueId]?.[field];
    return i18n.issueText(typeof value === 'string' && value.trim() ? value : base);
  };
  const issueTitle = issueText('title', rawIssueTitle);
  const specialLabel = rawSpecialLabel ? issueText('special_badge', rawSpecialLabel) : rawSpecialLabel;
  const backLabel = t('返回{label}', { label: specialLabel || i18n.issue(issueNumber) });
  const ctx = parseBreadcrumbContext(searchParams);
  const weeklyFrom =
    ctx.from === 'weekly' && ctx.weeklyFrom === 'archive'
      ? 'archive'
      : ctx.from === 'archive'
        ? 'archive'
        : 'home';

  const [rawSkills, setSkills] = useState<Skill[]>([]);
  const skills = useLocalizedSkills(rawSkills);
  const [copied, setCopied] = useState(false);
  const keyPoints = resolveKeyPoints(article);
  const focusTags = resolveFocusTags(article);
  const infographic = resolveInfographic(article);
  const uedTakeaway = resolveUedTakeaway(article);
  const headings = extractMarkdownHeadings(article.introduction);
  // 只有文章有译文时，仍按原文匹配相关技能。
  const relatedPreview =
    Object.keys(overlay.skills).length > 0
      ? resolveRelatedSkills(article, skills)
      : resolveRelatedSkills(rawArticle, rawSkills);
  const skillCodes = useMemo(() => buildSkillCodes(skills), [skills]);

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
            <strong className="v3-source">{article.source_name}</strong>
            <span>
              · {i18n.date(article.published_at)} · {i18n.readTime(estimateReadingMinutes(article.introduction))}
            </span>
          </div>
          <div className="v2-home-hero__actions v3-actions">
            <button type="button" className="v2-btn v2-btn--ghost v2-btn--small" onClick={handleCopy}>
              {copied ? t('已复制') : t('复制链接')}
            </button>
            <SharePosterButton
              buildModel={(shareUrl) =>
                mapArticlePoster(
                  article,
                  rawArticle.title,
                  posterIssue,
                  locale,
                  shareUrl,
                  currentIndex >= 0 ? currentIndex + 1 : 0,
                )
              }
            />
            <ReadOriginalButton
              url={article.original_url}
              linkStatus={article.link_status}
              articleId={article.id}
              size="middle"
              showIcon={false}
            />
          </div>
        </div>
        <h1>{article.title}</h1>
        {focusTags.length > 0 ? (
          <div className="v2-article-focus-tags">
            {focusTags.map((tag) => (
              <span className="v2-article-focus-tag" key={tag}>
                # {tag}
              </span>
            ))}
          </div>
        ) : null}
      </section>

      <div className="v2-article-layout v2-article-layout--no-toc v3-article-layout">
        <article className="v2-read-card">
          <div className="v2-read-stack">
            {keyPoints.length > 0 ? (
              <section className="v2-article-keypoints" aria-label={t('核心要点')}>
                <BlockTitle title={t('核心要点')} en="KEY TAKEAWAYS" />
                <div className="v2-keypoint-grid">
                  {keyPoints.map((point, index) => (
                    <article key={`${point.title}-${index}`} className="v2-keypoint-card">
                      <div className="v3-keypoint__head">
                        <span className="v2-keypoint-card__index">{pad2(index + 1)}</span>
                        <strong>{point.title}</strong>
                      </div>
                      <p>{point.summary}</p>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}

            {infographic ? <ArticleInfographic data={infographic} /> : null}

            <section className="v2-article-guide">
              <div>
                <BlockTitle title={t('导读正文')} en="SUMMARY" muted />
                <ArticleBody content={article.introduction} />
              </div>
              {uedTakeaway ? (
                <aside className="v2-takeaway">
                  <BlockTitle title={t('设计落地启示')} en="DESIGN TAKEAWAY" />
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
                {t('原文链接暂时无法访问，您可复制链接后手动打开：')}
                <br />
                {article.original_url}
              </p>
            ) : null}

            <div className="v2-read-cta">
              <div>
                <strong>{t('原文出处：{source}', { source: article.source_name })}</strong>
                <div className="v2-section-meta">{article.original_url}</div>
              </div>
              <ReadOriginalButton
                url={article.original_url}
                linkStatus={article.link_status}
                articleId={article.id}
                size="large"
                showIcon={false}
              />
            </div>
          </div>
        </article>

        <aside className="v2-featured-stack v3-rail">
          {headings.length > 0 ? (
            <section className="v2-side-card">
              <h2>{t('本文目录')}</h2>
              {headings.map((heading) => (
                <a key={heading.id} href={`#${heading.id}`} className="v2-toc-link">
                  {heading.text}
                </a>
              ))}
            </section>
          ) : null}
          {relatedPreview.length > 0 ? (
            <section className="v2-side-card">
              <h2>{t('同主题技能')}</h2>
              <p className="v3-rail__sub">RELATED METHODS · {pad2(relatedPreview.length)}</p>
              {relatedPreview.map((skill) => (
                <RelatedSkill key={skill.id} skill={skill} code={skillCodes[skill.id]} showStage />
              ))}
            </section>
          ) : null}
        </aside>
      </div>

      <div className="v2-pager">
        {prev ? (
          <Link href={articleHref(prev)}>
            <span><ArrowLeft /> {t('返回上一篇')}</span>
            <strong>{prev.title}</strong>
          </Link>
        ) : (
          <Link href={issueHref}>
            <span><ArrowLeft /> {backLabel}</span>
            <strong>{issueTitle}</strong>
          </Link>
        )}
        {next ? (
          <Link href={articleHref(next)} className="v3-pager__next">
            <span>{t('下一篇')} <ArrowRight /></span>
            <strong>{next.title}</strong>
          </Link>
        ) : (
          <span />
        )}
      </div>

      {relatedReading.length > 0 ? (
        <section>
          <SectionHead
            title={t('本期延伸阅读')}
            en="Further reading"
            extra={
              prev ? (
                <Link href={issueHref} className="v3-text-link">
                  {backLabel}<ArrowRight />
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
            {backLabel}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
