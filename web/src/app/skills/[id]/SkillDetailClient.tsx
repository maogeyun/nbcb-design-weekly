'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { Skill } from '@/types';
import { SKILL_CATEGORY_LABELS } from '@/lib/constants';
import { extractSkillHeadings } from '@/lib/v2-content';
import { V2SkillCategoryChip } from '@/components/v2/V2SkillCategoryChip';
import { SkillBody } from '@/components/v2/SkillBody';

function skillMarkdownHref(skill: Skill): string | null {
  if (!skill.file_path) return null;
  return `/skills/${skill.file_path}`;
}

function skillPackageHref(skill: Skill, hasPackage: boolean): string | null {
  if (!hasPackage || !skill.package_path) return null;
  return `/skills/${skill.package_path}`;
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
  const [copied, setCopied] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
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

  return (
    <div className="v2-page">
      <section className="v2-article-hero v2-glass-2">
        <div className="v2-article-hero__top">
          <div className="v2-article-card__meta">
            <V2SkillCategoryChip category={skill.category} />
            <span>
              {fileLabel}
              {hasPackage ? ' · 含资源包' : ''}
            </span>
          </div>
          <div className="v2-home-hero__actions" style={{ marginTop: 0 }}>
            <button type="button" className="v2-btn v2-btn--ghost v2-btn--small" onClick={handleCopy}>
              {copied ? '已复制' : '复制原文'}
            </button>
            {mdHref ? (
              <a
                className="v2-btn v2-btn--primary v2-btn--small"
                href={mdHref}
                download={skill.file_path}
              >
                下载 Skill (.md)
              </a>
            ) : null}
            {zipHref ? (
              <a
                className="v2-btn v2-btn--ghost v2-btn--small"
                href={zipHref}
                download={skill.package_path?.split('/').pop()}
              >
                下载资源包 (.zip)
              </a>
            ) : null}
          </div>
        </div>
        <h1>{skill.name}</h1>
        <p className="v2-page-desc">{skill.introduction}</p>
      </section>

      <div
        className={`v2-article-layout${headings.length === 0 ? ' v2-article-layout--no-toc' : ''}`}
      >
        {headings.length > 0 ? (
          <aside
            className={`v2-side-card v2-glass-2 v2-sticky-side v2-toc-card${tocOpen ? ' is-open' : ''}`}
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
                  className={`v2-toc-link${heading.level === 3 ? ' v2-toc-link--sub' : ''}`}
                >
                  {heading.text}
                </a>
              ))}
            </div>
          </aside>
        ) : null}

        <article className="v2-read-card v2-glass-2">
          {content ? <SkillBody content={content} /> : <p className="v2-page-desc">暂无详细内容</p>}
          <div className="v2-skill-download-bar v2-glass-3">
            <div>
              <strong>下载完整 {fileLabel}，直接导入 Cursor 或团队知识库使用</strong>
              <div className="v2-section-meta">
                文件：{fileLabel}
                {hasPackage ? ` · 资源包：${skill.package_path}` : ''}
              </div>
            </div>
            <div className="v2-home-hero__actions" style={{ marginTop: 0 }}>
              {mdHref ? (
                <a className="v2-btn v2-btn--primary" href={mdHref} download={skill.file_path}>
                  下载 Skill
                </a>
              ) : null}
              {zipHref ? (
                <a className="v2-btn v2-btn--ghost" href={zipHref} download={skill.package_path?.split('/').pop()}>
                  下载 .zip
                </a>
              ) : null}
            </div>
          </div>
        </article>

        <aside className="v2-featured-stack v2-sticky-side">
          <section className="v2-side-card v2-glass-2">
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
                <span>设计 / 产品</span>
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
            <section className="v2-side-card v2-glass-2">
              <h2>同阶段推荐技能</h2>
              {related.map((item) => (
                <Link key={item.id} href={`/skills/${item.id}`} className="v2-related-skill">
                  <strong>{item.name}</strong>
                  <p className="v2-page-desc">{item.introduction}</p>
                </Link>
              ))}
            </section>
          ) : null}
        </aside>
      </div>

      <div className="v2-pager">
        {prev ? (
          <Link href={`/skills/${prev.id}`} className="v2-glass-2">
            <span>← 返回技能库 / 上一项</span>
            <strong>{prev.name}</strong>
          </Link>
        ) : (
          <Link href="/skills" className="v2-glass-2">
            <span>← 返回技能库</span>
            <strong>浏览全部技能</strong>
          </Link>
        )}
        {next ? (
          <Link href={`/skills/${next.id}`} className="v2-glass-2" style={{ textAlign: 'right' }}>
            <span>下一项技能 →</span>
            <strong>
              {next.name} · {SKILL_CATEGORY_LABELS[next.category]}
            </strong>
          </Link>
        ) : (
          <Link href="/skills" className="v2-glass-2" style={{ textAlign: 'right' }}>
            <span>技能库 →</span>
            <strong>返回全部技能</strong>
          </Link>
        )}
      </div>
    </div>
  );
}
