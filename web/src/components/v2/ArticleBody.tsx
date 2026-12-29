'use client';

import type { ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  extractMarkdownHeadings,
  looksLikeMarkdown,
  type MarkdownHeading,
} from '@/lib/v2-content';

function flattenText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(flattenText).join('');
  if (typeof node === 'object' && 'props' in node) {
    return flattenText((node as { props?: { children?: ReactNode } }).props?.children);
  }
  return '';
}

function findHeadingId(
  headings: MarkdownHeading[],
  children: ReactNode,
): string | undefined {
  const text = flattenText(children).trim();
  return headings.find((item) => item.text === text)?.id;
}

export function ArticleBody({ content }: { content: string }) {
  const headings = extractMarkdownHeadings(content);

  if (!looksLikeMarkdown(content)) {
    return (
      <div className="v2-read-body">
        {content
          .split(/\n{2,}/)
          .map((paragraph) => paragraph.trim())
          .filter(Boolean)
          .map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
      </div>
    );
  }

  return (
    <div className="v2-read-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h2 id={findHeadingId(headings, children)}>{children}</h2>
          ),
          h2: ({ children }) => (
            <h2 id={findHeadingId(headings, children)}>{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 id={findHeadingId(headings, children)}>{children}</h3>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
