'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import { Children, Fragment, isValidElement, useState, type CSSProperties, type ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { looksLikeMarkdown } from '@/lib/v2-content';
import { pad2 } from '@/lib/v3-editorial';
import { skillTemplateCopyText, type SkillTemplateChunk } from '@/lib/skill-display';
import {
  splitStepHeading,
  type SkillCompareSide,
  type SkillOutline,
  type SkillSection,
} from '@/lib/skill-outline';
import { IconCheck, IconCross, IconWarn } from '@/components/v2/PublicIcons';

function flattenText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(flattenText).join('');
  if (typeof node === 'object' && 'props' in node) {
    return flattenText((node as { props?: { children?: ReactNode } }).props?.children);
  }
  return '';
}

function decorateEmojiText(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const pattern = /✅|❌|⚠️|⚠/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token === '✅') {
      parts.push(
        <span className="v2-inline-icon v2-inline-icon--ok" key={`emoji-${key}`}>
          <IconCheck size={15} />
        </span>,
      );
    } else if (token === '❌') {
      parts.push(
        <span className="v2-inline-icon v2-inline-icon--bad" key={`emoji-${key}`}>
          <IconCross size={15} />
        </span>,
      );
    } else {
      parts.push(
        <span className="v2-inline-icon v2-inline-icon--warn" key={`emoji-${key}`}>
          <IconWarn size={15} />
        </span>,
      );
    }
    key += 1;
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts.length > 0 ? parts : [text];
}

function decorateChildren(children: ReactNode): ReactNode {
  return Children.map(children, (child) => {
    if (typeof child === 'string') {
      return decorateEmojiText(child);
    }
    if (typeof child === 'number') {
      return child;
    }
    if (isValidElement<{ children?: ReactNode }>(child) && child.props.children != null) {
      return child;
    }
    return child;
  });
}

const NO_SECTIONS: SkillSection[] = [];

function SectionNumber({ section }: { section: SkillSection }) {
  return <span className="v3-sec-no">{pad2(section.number)}</span>;
}

function SkillMarkdownBlock({
  content,
  sections = NO_SECTIONS,
  level = 2,
}: {
  content: string;
  sections?: SkillSection[];
  level?: number;
}) {
  if (!looksLikeMarkdown(content)) {
    return (
      <>
        {content
          .split(/\n{2,}/)
          .map((paragraph) => paragraph.trim())
          .filter(Boolean)
          .map((paragraph, index) => (
            <p key={index}>{decorateEmojiText(paragraph)}</p>
          ))}
      </>
    );
  }

  // 渲染函数按出现顺序取章节；以源码行号记忆，重复调用时结果不变。
  const byLine = new Map<number, SkillSection | undefined>();
  const sectionAt = (line: number | undefined) => {
    if (line == null) return undefined;
    if (!byLine.has(line)) byLine.set(line, sections[byLine.size]);
    return byLine.get(line);
  };

  const renderSection: Components['h2'] = ({ node, children }) => {
    const section = sectionAt(node?.position?.start.line);
    if (!section) return <h2>{decorateChildren(children)}</h2>;
    return (
      <h2 id={section.id} className="v3-sec">
        <SectionNumber section={section} />
        <span>{decorateEmojiText(section.title)}</span>
      </h2>
    );
  };

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ children }) => <h2 className="v3-sec v3-sec--plain">{decorateChildren(children)}</h2>,
        h2: renderSection,
        h3:
          level === 3 && sections.length > 0
            ? (renderSection as Components['h3'])
            : ({ children }) => {
                const step = splitStepHeading(flattenText(children));
                if (!step) return <h3>{decorateChildren(children)}</h3>;
                return (
                  <h3 className="v3-step">
                    <span className="v3-step__no">{step.step}</span>
                    <span>{decorateEmojiText(step.title)}</span>
                  </h3>
                );
              },
        h4: ({ children }) => <h4>{decorateChildren(children)}</h4>,
        ol: ({ children, start }) => (
          <ol style={start && start !== 1 ? ({ counterReset: `v3-step ${start - 1}` } as CSSProperties) : undefined}>
            {children}
          </ol>
        ),
        p: ({ children }) => <p>{decorateChildren(children)}</p>,
        li: ({ children }) => <li>{decorateChildren(children)}</li>,
        strong: ({ children }) => <strong>{decorateChildren(children)}</strong>,
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

function CompareCard({
  side,
  tone,
  section,
}: {
  side: SkillCompareSide;
  tone: 'do' | 'dont';
  section?: SkillSection;
}) {
  const title = (
    <>
      {section ? <SectionNumber section={section} /> : null}
      <span>{side.title}</span>
    </>
  );
  return (
    <section className={`v3-dodont__card v3-dodont__card--${tone}`}>
      {section ? <h2 id={section.id}>{title}</h2> : <h3>{title}</h3>}
      <SkillMarkdownBlock content={side.body} />
    </section>
  );
}

function SkillTemplateBlock({ chunk, section }: { chunk: SkillTemplateChunk; section: SkillSection }) {
  const { t, htmlLang } = useI18n();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(skillTemplateCopyText(chunk));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Fragment>
      <h2 id={section.id || undefined} className="v3-sec">
        {section.number > 0 ? <SectionNumber section={section} /> : null}
        <span>{section.title}</span>
      </h2>
      <section className="v2-skill-template" aria-label={chunk.title}>
        <div className="v2-skill-template__head" lang={htmlLang}>
          <span className="v3-template__label">{t('TEMPLATE · 可直接复用模板')}</span>
          <div className="v2-skill-template__actions">
            <span className="v3-template__tag">Markdown</span>
            <button type="button" className="v2-btn v2-btn--ghost v2-btn--small" onClick={handleCopy}>
              {copied ? t('已复制') : t('复制模板')}
            </button>
          </div>
        </div>
        {chunk.body ? (
          <div className="v2-skill-template__body">
            <SkillMarkdownBlock content={chunk.body} />
          </div>
        ) : null}
      </section>
    </Fragment>
  );
}

export function SkillBody({ outline, lang }: { outline: SkillOutline; lang?: string }) {
  return (
    <div className="v2-read-body v3-skill-body" lang={lang}>
      {outline.blocks.map((block, index) => {
        switch (block.type) {
          case 'template':
            return <SkillTemplateBlock key={index} chunk={block.chunk} section={block.section} />;
          case 'compare':
            return (
              <div key={index} className="v3-dodont">
                <CompareCard side={block.good} tone="do" section={block.sections[0]} />
                <CompareCard side={block.bad} tone="dont" section={block.sections[1]} />
              </div>
            );
          case 'markdown':
            return (
              <SkillMarkdownBlock
                key={index}
                content={block.text}
                sections={block.sections}
                level={outline.level}
              />
            );
          default: {
            const exhaustive: never = block;
            return exhaustive;
          }
        }
      })}
    </div>
  );
}
