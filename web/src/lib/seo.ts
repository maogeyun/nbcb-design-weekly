import type { Metadata } from 'next';

export const SITE_ORIGIN = 'https://design-weekly.apps.grok.bot';

export const SEO_SITE_NAME = 'Moyu Weekly';
export const SEO_SITE_TAGLINE = 'Weekly picks in UI design, design practice and the AI frontier';
export const SEO_LOCALE = 'en_US';

/** 最终分享图切换点：只改这一处，即可在 `/og-wechat.png` 与 `/og-wechat.jpg` 之间切换。 */
export const OG_WECHAT_SRC = '/og-wechat.jpg';

export const DEFAULT_OG_IMAGE = {
  url: OG_WECHAT_SRC,
  width: 600,
  height: 600,
  type: 'image/jpeg',
  alt: 'Moyu Weekly',
} as const;

export type PageOgType = 'website' | 'article';

export function shareDescription(value?: string | null): string {
  const trimmed = value?.trim();
  return trimmed || SEO_SITE_TAGLINE;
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
      siteName: SEO_SITE_NAME,
      locale: SEO_LOCALE,
      type: ogType,
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: 'summary',
      title,
      description: desc,
      images: [OG_WECHAT_SRC],
    },
  };
}
