'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { Skill } from '@/types';
import { SKILL_CATEGORY_LABELS } from '@/lib/constants';
import { extractSkillHeadings } from '@/lib/v2-content';
import { prefersReducedMotion } from '@/lib/url-state';
import { V2SkillCategoryChip } from '@/components/v2/V2SkillCategoryChip';
import { SkillBody } from '@/components/v2/SkillBody';
import { downloadToastLabel, usePublicToast } from '@/components/v2/PublicToast';
import { IconCopy, IconDownload } from '@/components/v2/PublicIcons';
import { SKILL_APPLICABLE_ROLE, skillApplicabilityLabel } from '@/lib/skill-display';

function skillMarkdownHref(skill: Skill): string | null {
  if (!skill.file_path) return null;
  return `/skills/${skill.file_path}`;
}

function skillPackageHref(skill: Skill, hasPackage: boolean): string | null {
  if (!hasPackage || !skill.package_path) return null;
  return `/skills/${skill.package_path}`;
}

function readingLineOffset(): number {
  const header = document.querySelector('.pc-public-header-wrap');
  const headerBottom =
    header instanceof HTMLElement ? Math.max(header.getBoundingClientRect().bottom, 0) : 0;
  const crumb = document.querySelector('.pc-public-breadcrumb--sticky');
  if (crumb instanceof HTMLElement) {
    const crumbBottom = crumb.getBoundingClientRect().bottom;
    if (crumbBottom > headerBottom) {
      return crumbBottom + 14; // 锚点偏移为 12px，留 2px 容差
    }
  }
  return headerBottom + 14;
}

export function SkillDetailClient({
  skill,
  content,
  hasPackage,
  related,
  prev,
  next,
}: {
  skill: Skill;
  content: string;
  hasPackage: boolean;
  related: Skill[];
  prev: Skill | null;
  next: Skill | null;
}) {
  const { showToast } = usePublicToast();
  const [copied, setCopied] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [activeHeadingId, setActiveHeadingId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [showBackTop, setShowBackTop] = useState(false);
  const headings = useMemo(() => extractSkillHeadings(content), [content]);
  const mdHref = skillMarkdownHref(skill);
  const zipHref = skillPackageHref(skill, hasPackage);
  const fileLabel = skill.file_path ?? `${skill.id}.md`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content || skill.introduction);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  useEffect(() => {
    const updateReadingState = () => {
      const doc = document.documentElement;
      const max = Math.max(doc.scrollHeight - window.innerHeight, 1);
      const ratio = Math.min(Math.max(window.scrollY / max, 0), 1);
      setProgress(ratio);
      setShowBackTop(window.scrollY > 360);

      if (headings.length === 0) {
        setActiveHeadingId(null);
        return;
      }

      const atBottom =
        window.innerHeight + window.scrollY >= doc.scrollHeight - 4;
      if (atBottom) {
        setActiveHeadingId(headings[headings.length - 1]?.id ?? null);
        return;
      }

      const line = readingLineOffset();
      let current = headings[0]?.id ?? null;
      for (const heading of headings) {
        const node = document.getElementById(heading.id);
        if (!node) continue;
        if (node.getBoundingClientRect().top <= line) {
          current = heading.id;
        } else {
          break;
        }
      }
      setActiveHeadingId(current);
    };

    updateReadingState();
    window.addEventListener('scroll', updateReadingState, { passive: true });
    window.addEventListener('resize', updateReadingState);
    return () => {
      window.removeEventListener('scroll', updateReadingState);
      window.removeEventListener('resize', updateReadingState);
    };
  }, [headings]);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  return (
    <div className="v2-page v3-skill-page">
      <div
        className="v2-read-progress"
        role="progressbar"
        aria-label="阅读进度"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <span style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>

      <section className="v2-article-hero">
        <div className="v2-article-hero__top">
          <div className="v2-article-card__meta">
            <V2SkillCategoryChip category={skill.category} />
            <span>
              {skillApplicabilityLabel(skill)}
              {hasPackage ? ' · 含资源包' : ''}
            </span>
          </div>
          <div className="v2-home-hero__actions v3-actions">
            <button type="button" className="v2-btn v2-btn--ghost v2-btn--small" onClick={handleCopy}>
              <IconCopy size={14} />
              {copied ? '已复制' : '复制原文'}
            </button>
            {mdHref ? (
              <a
                className="v2-btn v2-btn--primary v2-btn--small"
                href={mdHref}
                download={skill.file_path}
                onClick={() => showToast(downloadToastLabel(skill.file_path))}
              >
                <IconDownload size={14} />
                下载 Skill (.md)
              </a>
            ) : null}
            {zipHref ? (
              <a
                className="v2-btn v2-btn--ghost v2-btn--small"
                href={zipHref}
                download={skill.package_path?.split('/').pop()}
                onClick={() =>
                  showToast(downloadToastLabel(skill.package_path?.split('/').pop()))
                }
              >
                <IconDownload size={14} />
                下载资源包 (.zip)
              </a>
            ) : null}
          </div>
        </div>
        <h1>{skill.name}</h1>
        <p className="v2-page-desc">{skill.introduction}</p>
      </section>

      <div
        className={`v2-article-layout v3-skill-layout${headings.length === 0 ? ' v2-article-layout--no-toc' : ''}`}
      >
        {headings.length > 0 ? (
          <aside
            className={`v2-side-card v2-sticky-side v2-toc-card${tocOpen ? ' is-open' : ''}`}
          >
            <button
              type="button"
              className="v2-toc-toggle"
              aria-expanded={tocOpen}
              onClick={() => setTocOpen((open) => !open)}
            >
              本文目录
              <span>{tocOpen ? '收起' : '展开'}</span>
            </button>
            <h2 className="v2-toc-title">本文目录</h2>
            <div className="v2-toc-list">
              {headings.map((heading) => (
                <a
                  key={heading.id}
                  href={`#${heading.id}`}
                  className={`v2-toc-link${heading.level === 3 ? ' v2-toc-link--sub' : ''}${
                    activeHeadingId === heading.id ? ' is-active' : ''
                  }`}
                >
                  {heading.text}
                </a>
              ))}
            </div>
          </aside>
        ) : null}

        <article className="v2-read-card">
          {content ? <SkillBody content={content} /> : <p className="v2-page-desc">暂无详细内容</p>}
          <div className="v2-skill-download-bar">
            <div>
              <strong>下载完整 {fileLabel}，直接导入 Cursor 或团队知识库使用</strong>
              <div className="v2-section-meta">
                文件：{fileLabel}
                {hasPackage ? ` · 资源包：${skill.package_path}` : ''}
              </div>
            </div>
            <div className="v2-home-hero__actions v3-actions">
              {mdHref ? (
                <a
                  className="v2-btn v2-btn--primary"
                  href={mdHref}
                  download={skill.file_path}
                  onClick={() => showToast(downloadToastLabel(skill.file_path))}
                >
                  <IconDownload size={15} />
                  下载 Skill
                </a>
              ) : null}
              {zipHref ? (
                <a
                  className="v2-btn v2-btn--ghost"
                  href={zipHref}
                  download={skill.package_path?.split('/').pop()}
                  onClick={() =>
                    showToast(downloadToastLabel(skill.package_path?.split('/').pop()))
                  }
                >
                  <IconDownload size={15} />
                  下载 .zip
                </a>
              ) : null}
            </div>
          </div>
        </article>

        <aside className="v2-featured-stack v2-sticky-side v3-rail">
          <section className="v2-side-card">
            <h2>技能信息</h2>
            <div className="v2-meta-list">
              <div>
                <span>所属阶段</span>
                <span>{SKILL_CATEGORY_LABELS[skill.category]}</span>
              </div>
              <div>
                <span>文件名称</span>
                <span>{fileLabel}</span>
              </div>
              <div>
                <span>文件格式</span>
                <span>Markdown</span>
              </div>
              <div>
                <span>适用角色</span>
                <span>{SKILL_APPLICABLE_ROLE}</span>
              </div>
              {hasPackage ? (
                <div>
                  <span>资源包</span>
                  <span>{skill.package_path}</span>
                </div>
              ) : null}
            </div>
          </section>
          {related.length > 0 ? (
            <section className="v2-side-card">
              <h2>同阶段推荐</h2>
              {related.map((item, index) => (
                <Link key={item.id} href={`/skills/${item.id}`} className="v2-related-skill">
                  <span className="v3-rail__num">{String(index + 1).padStart(2, '0')}</span>
                  <span className="v3-rail__text">
                    <strong>{item.name}</strong>
                    <span className="v2-related-skill__desc">{item.introduction}</span>
                  </span>
                </Link>
              ))}
            </section>
          ) : null}
        </aside>
      </div>

      <div className="v2-pager">
        {prev ? (
          <Link href={`/skills/${prev.id}`}>
            <span>← 返回技能库 / 上一项</span>
            <strong>{prev.name}</strong>
          </Link>
        ) : (
          <Link href="/skills">
            <span>← 返回技能库</span>
            <strong>浏览全部技能</strong>
          </Link>
        )}
        {next ? (
          <Link href={`/skills/${next.id}`} className="v3-pager__next">
            <span>下一项技能 →</span>
            <strong>
              {next.name} · {SKILL_CATEGORY_LABELS[next.category]}
            </strong>
          </Link>
        ) : (
          <Link href="/skills" className="v3-pager__next">
            <span>技能库 →</span>
            <strong>返回全部技能</strong>
          </Link>
        )}
      </div>

      {showBackTop ? (
        <button
          type="button"
          className="v2-back-top"
          onClick={scrollToTop}
          aria-label="返回顶部"
        >
          返回顶部
        </button>
      ) : null}
    </div>
  );
}
