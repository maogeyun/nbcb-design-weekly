'use client';

import { Tag } from 'antd';
import type { ArticleCategory } from '@/types';
import { CATEGORY_LABELS } from '@/lib/constants';
import { categoryTagStyles } from '@/lib/tokens';

export function CategoryTag({ category }: { category: ArticleCategory }) {
  const style = categoryTagStyles[category];
  return (
    <Tag
      variant="outlined"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        margin: 0,
        width: 'fit-content',
        alignSelf: 'flex-start',
        color: style.color,
        background: style.background,
        borderColor: style.border,
        fontWeight: 500,
      }}
    >
      <span
        aria-hidden
        style={{ width: 6, height: 6, borderRadius: '50%', background: style.dot }}
      />
      {CATEGORY_LABELS[category]}
    </Tag>
  );
}
