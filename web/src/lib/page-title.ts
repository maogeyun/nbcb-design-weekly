import { SEO_SITE_NAME } from '@/lib/seo';

export function pageTitle(name?: string | null): string {
  const trimmed = name?.trim();
  return trimmed ? `${trimmed} · ${SEO_SITE_NAME}` : SEO_SITE_NAME;
}
