'use client';

import type { LinkStatus } from '@/types';
import { isStaticExportMode } from '@/lib/public-data-client';
import { IconExternal } from '@/components/v2/PublicIcons';
import { ArrowUpRight } from '@/components/v3/V3Arrows';

interface ReadOriginalButtonProps {
  url: string;
  linkStatus: LinkStatus;
  articleId?: string;
  size?: 'small' | 'middle' | 'large';
  block?: boolean;
  label?: string;
  showIcon?: boolean;
}

export function ReadOriginalButton({
  url,
  linkStatus,
  articleId,
  size = 'middle',
  block = false,
  label = '阅读原文',
  showIcon = true,
}: ReadOriginalButtonProps) {
  const broken = linkStatus === 'link_broken' || !url.trim();

  const handleClick = async () => {
    if (broken) return;
    if (articleId && !isStaticExportMode()) {
      try {
        await fetch(`/api/articles/${articleId}/click`, { method: 'POST' });
      } catch {
        // non-blocking
      }
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <button
      type="button"
      className={`v2-btn v2-btn--primary v3-read-original${size === 'large' ? '' : ' v2-btn--small'}${
        block ? ' v3-btn--block' : ''
      }`}
      disabled={broken}
      title={broken ? '原文链接暂时无法访问' : undefined}
      onClick={handleClick}
    >
      {showIcon ? <IconExternal size={14} /> : null}
      {label}
      {showIcon ? null : <ArrowUpRight />}
    </button>
  );
}
