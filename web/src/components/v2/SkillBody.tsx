'use client';

import { Children, isValidElement, useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  extractSkillHeadings,
  looksLikeMarkdown,
  type MarkdownHeading,
} from '@/lib/v2-content';
import {
  skillTemplateCopyText,
  splitSkillContent,
  type SkillTemplateChunk,
} from '@/lib/skill-display';
import { IconCheck, IconCopy, IconCross, IconWarn } from '@/components/v2/PublicIcons';

function flattenText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(flattenText).join('');
  if (typeof node === 'object' && 'props' in node) {
    return flattenText((node as { props?: { children?: ReactNode } }).props?.children);
  }
  return '';
}

function takeHeadingId(
  headings: MarkdownHeading[],
  used: Set<string>,
  children: ReactNode,
): string | undefined {
  const text = flattenText(children).trim();
  const heading = headings.find((item) => item.text === text && !used.has(item.id));
  if (!heading) return undefined;
  used.add(heading.id);
  return heading.id;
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

function SkillMarkdownBlock({
  content,
  headings,
  used,
}: {
  content: string;
  headings: MarkdownHeading[];
  used: Set<string>;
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

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ children }) => <h2>{decorateChildren(children)}</h2>,
        h2: ({ children }) => (
          <h2 id={takeHeadingId(headings, used, children)}>{decorateChildren(children)}</h2>
        ),
        h3: ({ children }) => (
          <h3 id={takeHeadingId(headings, used, children)}>{decorateChildren(children)}</h3>
        ),
        h4: ({ children }) => <h4>{decorateChildren(children)}</h4>,
        p: ({ children }) => <p>{decorateChildren(children)}</p>,
        li: ({ children }) => <li>{decorateChildren(children)}</li>,
        strong: ({ children }) => <strong>{decorateChildren(children)}</strong>,
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

function SkillTemplateBlock({
  chunk,
  headings,
  used,
}: {
  chunk: SkillTemplateChunk;
  headings: MarkdownHeading[];
  used: Set<string>;
}) {
  const [copied, setCopied] = useState(false);
  const headingId = takeHeadingId(headings, used, chunk.title);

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
    <section className="v2-skill-template">
      <span className="v3-template__label">TEMPLATE · 可直接复用模板</span>
      <div className="v2-skill-template__head">
        <h2 id={headingId}>{chunk.title}</h2>
        <div className="v2-skill-template__actions">
          <span className="v2-chip v2-chip--neutral">Markdown</span>
          <button
            type="button"
            className="v2-btn v2-btn--ghost v2-btn--small v3-btn-mono"
            onClick={handleCopy}
          >
            <IconCopy size={15} />
            {copied ? '已复制' : '复制模板'}
          </button>
        </div>
      </div>
      {chunk.body ? (
        <div className="v2-skill-template__body">
          <SkillMarkdownBlock content={chunk.body} headings={headings} used={used} />
        </div>
      ) : null}
    </section>
  );
}

export function SkillBody({ content }: { content: string }) {
  const headings = extractSkillHeadings(content);
  const used = new Set<string>();
  const chunks = splitSkillContent(content);

  return (
    <div className="v2-read-body">
      {chunks.map((chunk, index) =>
        chunk.type === 'template' ? (
          <SkillTemplateBlock
            key={`template-${chunk.title}-${index}`}
            chunk={chunk}
            headings={headings}
            used={used}
          />
        ) : (
          <SkillMarkdownBlock
            key={`md-${index}`}
            content={chunk.text}
            headings={headings}
            used={used}
          />
        ),
      )}
    </div>
  );
}
