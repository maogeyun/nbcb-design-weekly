import type { Metadata } from 'next';
import { SITE_NAME, SITE_TAGLINE } from '@/lib/constants';

export const SITE_ORIGIN = 'https://design-weekly.apps.grok.bot';

export const DEFAULT_OG_IMAGE = {
  url: '/og-wechat.png',
  width: 600,
  height: 600,
  alt: '摸鱼周刊 · Moyu Weekly',
} as const;

export type PageOgType = 'website' | 'article';

export function shareDescription(value?: string | null): string {
  const trimmed = value?.trim();
  return trimmed || SITE_TAGLINE;
}

/** 完整写出 openGraph / twitter，避免 Next 浅合并丢掉默认分享图。 */
export function buildPageMetadata({
  title,
  description,
  path,
  ogType = 'website',
}: {
  title: string;
  description: string;
  path: string;
  ogType?: PageOgType;
}): Metadata {
  const desc = shareDescription(description);
  return {
    title: { absolute: title },
    description: desc,
    openGraph: {
      title,
      description: desc,
      url: path,
      siteName: SITE_NAME,
      locale: 'zh_CN',
      type: ogType,
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: 'summary',
      title,
      description: desc,
      images: ['/og-wechat.png'],
    },
  };
}
